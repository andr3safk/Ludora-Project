# Autenticación de Ludora (LP-22)

Documento técnico del registro con verificación de correo. La configuración operativa
del correo está en [`docs/email-setup.md`](./email-setup.md) y la decisión de
arquitectura en el [ADR 0002](./adr/0002-autenticacion-y-correo.md).

**Alcance:** alta de cuenta, creación del perfil y confirmación del correo. Login,
cierre de sesión y recuperación de contraseña pertenecen a la historia 2.2 y todavía
no están implementados; `/login` es un marcador.

## Flujo de registro y verificación

```mermaid
sequenceDiagram
    autonumber
    actor U as Persona
    participant R as /register
    participant A as registerAction
    participant DB as Postgres
    participant S as Supabase Auth
    participant M as Brevo SMTP
    participant C as /auth/confirm
    participant D as /diary

    U->>R: correo, username y contraseña
    R->>R: validación con Zod en el cliente
    R->>A: server action con FormData
    A->>A: normaliza y valida con Zod en el servidor
    A->>DB: consulta si el username existe
    alt username ocupado
        DB-->>A: fila existente
        A-->>R: error en el campo username
    else username disponible
        A->>S: signUp(email, password, data.username)
        S->>DB: INSERT en auth.users
        DB->>DB: trigger public.handle_new_user()
        alt perfil válido
            DB-->>S: commit
            S->>M: correo de confirmación
            M-->>U: enlace con code o token_hash
            A-->>R: redirect a /register/check-email
        else username ausente, inválido o duplicado
            DB-->>S: error y rollback del INSERT
            S-->>A: error de base de datos
            A-->>R: error de username
        end
    end
    U->>C: abre el enlace del correo
    C->>S: verifyOtp(token_hash, type) o exchangeCodeForSession(code)
    S-->>C: sesión y cookies
    C-->>D: redirect a next seguro (por defecto /diary)
```

Pasos concretos:

1. `/register` valida en el cliente y envía la server action `registerAction`.
2. La acción normaliza el correo y el username a minúsculas y sin espacios, y vuelve a
   validar con Zod.
3. Antes de llamar a Supabase consulta `public.profiles` para detectar un username
   ocupado y dar un error inmediato. Esta consulta es una comodidad: la garantía final
   es el `UNIQUE` de la base de datos.
4. `signUp` envía `email`, `password`, `options.data.username` y
   `emailRedirectTo: <origen actual>/auth/confirm`. El origen se obtiene de
   `x-forwarded-host` / `x-forwarded-proto` (o `host` en local), no de un valor fijo.
   Además, `getRequestOrigin()` contrasta el host con los hosts automáticos de Vercel
   (`VERCEL_URL`, `VERCEL_BRANCH_URL`, `VERCEL_PROJECT_PRODUCTION_URL`) o con
   localhost; si no coincide, cancela el registro en lugar de generar un enlace a un
   dominio arbitrario. No se añade ninguna variable de entorno nueva. En Vercel, el
   dominio público debe ser uno de los que exponen esas variables automáticas; si se
   usa un dominio personalizado que no aparezca en ellas, hay que revisar esa lista
   antes de activar el registro en ese entorno.
5. El trigger de Postgres crea el perfil en la misma transacción que el alta en
   `auth.users`.
6. Supabase envía el correo con el enlace de confirmación.
7. Al abrir el enlace, `/auth/confirm` valida el `token_hash` + `type` o canjea el
   `code`, crea la sesión en cookies y redirige a una ruta interna segura.

## Perfil creado por el trigger

La migración `drizzle/0001_auth-users-profile-trigger.sql` define
`public.handle_new_user()` y el trigger `on_auth_user_created`:

```sql
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    lower(new.raw_user_meta_data ->> 'username')
  );

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
```

- `security definer` permite insertar en `public.profiles` desde el trigger de
  `auth.users`; `search_path = ''` obliga a usar nombres totalmente calificados.
- `EXECUTE` se revoca a los roles de API: la función solo debe correr desde el trigger.
- El `username` llega en `raw_user_meta_data.username` porque lo envía `signUp`. Se
  guarda en minúsculas tanto en `username` como en `display_name`.
- Si falta el username, `lower(NULL)` deja `NULL` y se viola el `NOT NULL`. Si no
  cumple `^[a-z0-9_]{3,20}$`, se viola el `CHECK`. Si ya existe, se viola el `UNIQUE`.
- En los tres casos el `INSERT` del trigger falla y **revierte el alta completa en
  `auth.users`**: no quedan usuarios de Auth sin perfil. La acción traduce el error de
  base de datos a un error controlado de username.

### Rollback exacto del trigger

Para deshacer la migración, en este orden:

```sql
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
```

La propia migración ejecuta esos dos `drop` al principio para poder reaplicarse. Si se
hace rollback, los registros nuevos dejan de crear perfil automáticamente; no se debe
hacer en un entorno con altas activas sin un plan para los perfiles.

### Aplicar la migración

El comando exacto, una vez revisado el SQL y con `DATABASE_URL` configurada en
`.env.local`, es:

```bash
pnpm db:migrate
```

No se ejecutó durante LP-22: la migración queda en el repositorio para que la revise y
la aplique el responsable. Si la migración no tiene permisos sobre `auth.users` (por
ejemplo, si el rol de `DATABASE_URL` no es el propietario del schema `auth`), abre el
archivo `drizzle/0001_auth-users-profile-trigger.sql` en **Supabase → SQL Editor** y
ejecútalo con el rol `postgres` del proyecto. No hace falta volver a ejecutar
`pnpm db:migrate` después: el SQL es idempotente al inicio porque elimina el trigger y
la función antes de recrearlos.

### Verificar que existen la función y el trigger

Dos consultas de solo lectura:

```sql
-- Trigger en auth.users
select tgname, tgrelid::regclass as table_name, tgenabled
from pg_trigger
where tgname = 'on_auth_user_created';

-- Función en public
select n.nspname, p.proname, p.prosecdef, p.proconfig
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'handle_new_user';
```

La primera debe devolver `on_auth_user_created` sobre `auth.users`; la segunda debe
devolver `handle_new_user` en `public`, con `prosecdef = true` y `search_path=` en
`proconfig`.

## Respuesta de `signUp` cuando el correo ya existe

El comportamiento depende de la configuración del proyecto de Supabase:

- Con **Confirm email** y **Confirm phone** activos, `signUp` no devuelve error y
  entrega un usuario con `data.user.identities` vacío.
- Si al menos uno de los dos está apagado, devuelve un error del tipo
  `User already registered` / `user_already_exists`.

La app trata ambos caminos como **éxito neutro**:

- Si `mapSignUpError` detecta `email-exists`, no muestra error: continúa a
  `/register/check-email`.
- Si no hay error y `data.user?.identities?.length === 0`, tampoco muestra error.
- En ambos casos se guarda el correo en una cookie `httpOnly` durante 10 minutos y se
  muestra el mensaje neutro. La persona ve el mismo resultado exista o no la cuenta.
- Cuando `/auth/confirm` completa la verificación, borra la cookie del correo pendiente
  y la del enfriamiento de reenvío: ya no hacen falta y no conviene conservar PII.
- Solo los errores que no son de correo existente (contraseña, username, límite,
  envío o fallo genérico) se muestran en el formulario.

El correo se muestra enmascarado (`p***@example.com`) y nunca se escribe en logs.

## Reglas de username

- Formato: `^[a-z0-9_]{3,20}$`.
- Se normaliza a minúsculas y se recortan espacios antes de validar.
- Solo letras ASCII minúsculas, dígitos y guion bajo. No se permiten espacios,
  acentos, guiones ni puntos.
- Es único en `public.profiles.username` y público: se usará en `/@username`.
- La app comprueba antes de `signUp`; la base de datos lo garantiza con `CHECK` y
  `UNIQUE`.

**Lista de reservados** en `src/features/auth/reserved-usernames.ts` (comparación sin
distinguir mayúsculas):

`admin`, `administrator`, `root`, `support`, `soporte`, `help`, `ayuda`, `api`,
`auth`, `login`, `logout`, `register`, `registro`, `signup`, `signin`, `settings`,
`ajustes`, `profile`, `perfil`, `diary`, `diario`, `search`, `buscar`, `stats`,
`estadisticas`, `design`, `ludora`, `www`, `u`, `me`, `null`, `undefined`.

La lista vive en un solo módulo y la validación de Zod la aplica tanto en cliente como
en servidor. Si se añade una ruta reservada nueva, se actualiza esa lista, sus pruebas
y este documento.

## Política de contraseña

- Longitud: **8 a 72 caracteres**.
- Sin reglas de complejidad forzadas (no se exige mayúscula, número ni símbolo).
- No puede ser igual al correo ni al username, sin distinguir mayúsculas.
- El máximo de 72 evita depender del truncamiento de bcrypt.
- La validación se hace en cliente y en servidor con el mismo esquema Zod. Además,
  Supabase debe tener la longitud mínima en 8.

## `/auth/confirm`: doble flujo

El route handler `src/app/auth/confirm/route.ts` acepta los dos formatos actuales:

1. **`token_hash` + `type`:** llama a `supabase.auth.verifyOtp({ token_hash, type })`.
   Es el flujo recomendado para la plantilla de correo porque no depende del
   navegador que inició el registro.
2. **`code`:** llama a `supabase.auth.exchangeCodeForSession(code)`. Es el flujo PKCE
   que usa el enlace por defecto de Supabase.

Tipos permitidos para `token_hash`:

`signup`, `invite`, `magiclink`, `recovery`, `email_change`, `email`.

Reglas:

- Si vienen `token_hash` y un `type` válido, se usa `verifyOtp`; el `code` se ignora.
- Si no hay `token_hash` válido pero sí `code`, se usa `exchangeCodeForSession`.
- Si no hay ninguno, o el `type` no está permitido, se redirige a
  `/verification-failed`.
- Cualquier error de Supabase o excepción también redirige a `/verification-failed`.
- No se devuelve JSON, no se registran tokens, códigos ni correos. El logger solo
  escribe un mensaje genérico con la etapa `auth-confirm`.
- La respuesta correcta es un redirect a `next` o, por defecto, a `/diary`.

### Limitación de PKCE

El flujo `code` guarda un verificador en el navegador que inició el registro. Si el
enlace se abre en otro navegador o dispositivo, el canje falla y se muestra
`/verification-failed`; la sesión no se crea en ese navegador. La plantilla con
`token_hash` evita esta limitación y está entre los pendientes de
[`docs/email-setup.md`](./email-setup.md).

## Protección de `next` contra open redirect

`safeNextPath(value, fallback = "/diary")` solo acepta rutas internas:

- Debe empezar por `/`.
- Rechaza `//` (protocol-relative), esquemas externos (`https:`, `javascript:`),
  barras invertidas y `%5c`, espacios y caracteres de control.
- Resuelve la ruta contra un origen ficticio y comprueba que el origen no cambió.
- Devuelve `pathname + search + hash` o el fallback.

El parámetro `next` es una entrada no confiable. No se debe redirigir con el valor
crudo ni confiar en una comprobación de prefijo.

## `getClaims` en servidor y proxy

- `src/lib/supabase/server.ts` crea un cliente nuevo por petición y no reutiliza
  sesiones. Para validar la identidad, usa **`getClaims()`** en el código que la
  necesite; el proxy lo llama para refrescar las cookies.
- El proxy (`src/proxy.ts` → `src/lib/supabase/proxy.ts`) llama a `getClaims()` en cada
  petición para refrescar las cookies de sesión. **No protege rutas**: solo mantiene la
  sesión al día.
- **Estado actual:** la app todavía no protege rutas; `/diary` no comprueba sesión.
  La protección de las rutas privadas llega con el login de la historia 2.2. Hasta
  entonces, la verificación de correo es obligatoria a nivel de Supabase, pero no un
  requisito de acceso en la app.
- Nunca se usa `getSession()` para confiar en la identidad. `getSession()` lee la
  cookie y devuelve lo que haya; no verifica la firma del JWT. Para autorizar una
  acción hay que usar `getClaims()` y comprobar `claims.sub`.
- La `service_role` nunca va al cliente. La única clave que llega al navegador es
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, y RLS es la barrera.
- Drizzle se conecta con un rol que se salta RLS: toda consulta de servidor debe
  filtrar por el `user_id` de la sesión (ver `docs/data-model.md`).
- No se registran correos, contraseñas, tokens, códigos ni cookies. El logger redacta
  claves sensibles y Sentry tiene `sendDefaultPii: false`.

## Mensajes y estados de la interfaz

| Situación | Texto o comportamiento |
| --- | --- |
| Registro aceptado (nuevo o correo existente) | `Revisa tu correo. Si la dirección es válida, te enviamos un enlace para verificar tu cuenta` |
| Reenvío | `Si la dirección es válida, te enviamos un nuevo enlace de verificación.` |
| Sin registro pendiente | `No hay un registro pendiente` y enlace para volver a `/register`. |
| Username ocupado (pre-consulta) | `Ese nombre de usuario ya está en uso` |
| Username rechazado por el trigger | `No pudimos crear la cuenta; prueba con otro nombre de usuario.` |
| Username inválido | `El nombre de usuario debe tener entre 3 y 20 caracteres y solo puede usar letras minúsculas, números y guiones bajos.` |
| Username reservado | `Ese nombre de usuario no está disponible.` |
| Contraseña corta o larga | `La contraseña debe tener al menos 8 caracteres.` / `La contraseña no puede tener más de 72 caracteres.` |
| Contraseña igual al correo | `La contraseña no puede ser igual a tu correo electrónico.` |
| Contraseña igual al username | `La contraseña no puede ser igual a tu nombre de usuario.` |
| Límite de peticiones | `Demasiados intentos, espera unos minutos.` |
| Fallo al enviar el correo | `No pudimos enviar el correo de verificación; inténtalo en unos minutos.` |
| Error genérico | `No pudimos crear la cuenta. Inténtalo de nuevo.` |
| Enlace inválido, expirado o reutilizado | `/verification-failed` con `No pudimos verificar tu correo`. |

## Referencias

- Configuración de correo: [`docs/email-setup.md`](./email-setup.md)
- Decisión de arquitectura: [`docs/adr/0002-autenticacion-y-correo.md`](./adr/0002-autenticacion-y-correo.md)
- Casos de QA: [`docs/qa/test-cases/epic-02-registro.md`](./qa/test-cases/epic-02-registro.md)
