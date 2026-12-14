# Autenticación de Ludora

Documento técnico del registro, la verificación de correo, el inicio de sesión y la
protección de rutas. La configuración operativa del correo está en
[`docs/email-setup.md`](./email-setup.md); las decisiones de arquitectura están en el
[ADR 0002](./adr/0002-autenticacion-y-correo.md) y el
[ADR 0003](./adr/0003-proteccion-de-rutas-y-sesion.md).

**Alcance:** alta de cuenta, creación del perfil, confirmación del correo (LP-22),
inicio y cierre de sesión, persistencia de la sesión y protección de rutas privadas
(LP-23). Recuperación de contraseña (2.3), login social (2.4), edición de perfil y
login con nombre de usuario quedan fuera de este documento.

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

## Inicio de sesión

```mermaid
sequenceDiagram
    autonumber
    actor U as Persona
    participant L as /login
    participant A as loginAction
    participant S as Supabase Auth
    participant C as Cookies
    participant D as Ruta privada

    U->>L: correo y contraseña
    L->>L: validación con Zod en el cliente
    L->>A: server action con FormData
    A->>A: normaliza y valida con Zod en el servidor
    A->>S: signInWithPassword
    alt credenciales válidas
        S-->>A: sesión
        A->>C: escribe las cookies de sesión
        A-->>D: redirect a next seguro (/diary)
    else correo sin verificar
        S-->>A: email_not_confirmed
        A->>C: cookie temporal del correo pendiente
        A-->>L: "Tu correo aún no está verificado" + enlace de reenvío
    else credenciales inválidas
        S-->>A: invalid_credentials
        A-->>L: "Correo o contraseña incorrectos"
    end
```

Reglas del login:

- `loginSchema` valida un correo válido y una contraseña no vacía de máximo 72
  caracteres. **No** aplica el mínimo de 8 ni las reglas de igualdad del registro: una
  cuenta existente puede tener otra política y no se debe rechazar antes de preguntar
  a Supabase.
- `loginAction` vuelve a validar en el servidor, llama a
  `signInWithPassword({ email, password })` y, si funciona, redirige a un `next`
  saneado con `safeNextPath` (por defecto `/diary`).
- El estado que devuelve la acción incluye el correo para conservarlo en el formulario,
  pero **nunca** la contraseña.
- Los errores de credenciales (`invalid_credentials`, `user_banned`, correo
  inexistente) muestran exactamente `Correo o contraseña incorrectos`, con el mismo
  estado y sin pistas sobre si el correo existe.
- El límite de intentos muestra `Demasiados intentos, espera unos minutos.`.
- Un error inesperado muestra un mensaje genérico y se registra en el logger y Sentry.
  Los fallos esperados de credenciales solo dejan un `logger.warn` sin correo, sin
  contraseña y sin enviar el error a Sentry.
- La UI de `/login` es mobile-first, usa los mismos componentes accesibles que el
  registro, conserva el `next` en un campo oculto y revalida ese valor en el servidor.

### `email_not_confirmed` y anti-enumeración

Supabase Auth (GoTrue) comprueba primero las credenciales y después la confirmación del
correo. En el flujo actual, `signInWithPassword` devuelve `email_not_confirmed` solo
cuando la contraseña es correcta; con una contraseña incorrecta devuelve
`invalid_credentials` sin revelar el estado de la cuenta. La comprobación está en la
lógica de emisión de tokens de GoTrue (`internal/api/token.go`) y en la tabla de
códigos de error de Supabase Auth.

Por eso decidimos mostrar el mensaje específico `Tu correo aún no está verificado` y
un enlace a `/register/check-email`. La acción guarda el correo normalizado en
`ludora_pending_email` (10 minutos) para que el reenvío funcione sin volver a pedirlo.
No se muestra el correo en el mensaje ni se registra en logs.

Si una versión alojada de Supabase cambiara ese orden y devolviera el código también
con contraseñas incorrectas, el mensaje específico se convertiría en un oráculo de
existencia. En ese caso hay que volver al mensaje genérico y mantener el enlace de
reenvío solo para usuarios que ya hayan iniciado sesión o verificado el correo.

## Protección de rutas y sesión

```mermaid
flowchart TD
    R["Petición"] --> P["proxy.updateSession()"]
    P -->|"ruta privada sin claims"| L["/login?next=..."]
    P -->|"ruta auth-only con claims"| D["/diary"]
    P -->|"ruta pública"| N["Render"]
    P -->|"ruta privada con claims"| A["(app)/layout"]
    A --> U["requireUser()"]
    U -->|"sin sesión, error o env ausente"| L
    U -->|"sesión válida"| PAGE["Página privada"]
```

La protección tiene dos capas y la segunda es la autoritativa:

1. **Proxy (`src/lib/supabase/proxy.ts`).** Refresca la sesión con `getClaims()`, redirige
   pronto las rutas privadas sin sesión a `/login?next=<ruta>` y, si hay sesión, saca a
   `/diary` de `/login` y `/register`. También añade
   `Cache-Control: private, no-store` a las respuestas privadas. El proxy no es la
   única barrera: una navegación de cliente puede no pasar por él.
2. **Layout de `(app)`.** `src/app/(app)/layout.tsx` llama a `requireUser()` en cada
   petición. Si no hay sesión, redirige a `/login`; si hay, entrega el usuario a la
   página. `requireUser()` usa `getCurrentUser()`, memoizado con `cache` de React y
   basado en `getClaims()`. Si faltan las variables de Supabase, el cliente falla o
   `getClaims()` devuelve un error, se trata como **sin sesión** (fail closed): nunca se
   concede acceso por error.

Las rutas viven en un solo lugar, `src/lib/auth/routes.ts`:

- `PRIVATE_PATH_PREFIXES`: `/diary`, `/search`, `/stats` y `/profile`. La comparación
  es por segmento (`/diary` y `/diary/subruta`, pero no `/diary-x`) y sensible a
  mayúsculas, igual que las rutas de Next.
- `AUTH_ONLY_PATHS`: `/login` y `/register`, exactos. `/register/check-email` no es
  auth-only.
- Un test comprueba que cada elemento de `src/config/navigation.ts` es una ruta
  privada. Al añadir una ruta privada nueva hay que sumarla a `PRIVATE_PATH_PREFIXES` y
  colocarla bajo `(app)`.

Siguen siendo públicas `/`, `/api/health`, `/design`, `/sentry-example-page`,
`/api/sentry-example-api`, `/auth/confirm`, `/register/check-email` y
`/verification-failed`. Las dos rutas de Sentry se bloquean solas en producción.

`requireUser(nextPath?)` usa `safeNextPath` para que el destino del login también sea
seguro. El proxy conserva la ruta original en `next`; si la comprobación del layout
actúa primero, usa `/diary` como destino por defecto.

## Cierre de sesión

- El cierre de sesión es una **server action enviada por `<form>` con POST**, nunca un
  enlace GET. Un GET podría dispararse con un prefetch o un crawler.
- `logoutAction` llama a `signOut({ scope: "local" })` de forma explícita. El scope por
  defecto del cliente JavaScript es `global`, que cerraría la sesión en **todos** los
  dispositivos; Ludora solo debe cerrar el navegador actual.
- Si `signOut` falla, la acción limpia igualmente las cookies locales de Supabase
  (`sb-*-auth-token`, chunks, code verifiers) y las cookies del registro pendiente, y
  redirige a `/login`. La sesión remota puede quedar abierta hasta que expire.
- El access token ya emitido sigue siendo válido hasta su expiración aunque se cierre
  la sesión local. Es un riesgo aceptado: el token vive en cookies `HttpOnly` y las
  operaciones sensibles deben volver a validar con `getClaims()`/`getUser()`. No se
  puede revocar un JWT ya emitido sin una lista de revocación propia.
- El botón está en la barra lateral a partir de `md` y en `/profile` en móvil. La barra
  inferior móvil no tiene espacio para otra acción.
- Las rutas privadas responden con `Cache-Control: private, no-store` para que el botón
  Atrás no muestre contenido privado cacheado después del logout. El comportamiento
  exacto de la caché de atrás varía entre navegadores y se comprueba en QA manual.

## Persistencia de la sesión

`@supabase/ssr` guarda la sesión en cookies `HttpOnly` y el proxy la refresca en cada
petición con `getClaims()`. La sesión sobrevive a recargar la página y a cerrar y
reabrir el navegador mientras el refresh token siga siendo válido y no se haya cerrado
la sesión. `getCurrentUser()` se memoiza por petición para no repetir la validación
dentro del mismo render.

Con dos pestañas, cerrar sesión en una borra las cookies compartidas; la otra pierde el
acceso en la siguiente navegación o petición al servidor. Un logout `local` en un
navegador no cierra la sesión de otro navegador ni de otro dispositivo: para eso haría
falta un logout global y una confirmación explícita, que quedan fuera de esta historia.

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
- El login **no** aplica esta política: solo exige que la contraseña no esté vacía y
  que no supere 72 caracteres, para no rechazar cuentas creadas con otras reglas.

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
  necesite.
- El proxy (`src/proxy.ts` → `src/lib/supabase/proxy.ts`) llama a `getClaims()` para
  refrescar las cookies de sesión y hacer la redirección temprana de rutas privadas y
  auth-only. **No es la única barrera**: el layout de `(app)` vuelve a exigir sesión.
- `src/lib/auth/session.ts` expone `getCurrentUser()` (memoizado con `cache`) y
  `requireUser()`. `getCurrentUser()` devuelve `null` si faltan variables, si
  `getClaims()` falla o si no hay `claims.sub`; nunca lanza hacia la página.
- `requireUser()` es la comprobación autoritativa para páginas privadas. Redirige a
  `/login?next=...` sin sesión y usa `safeNextPath` para el destino.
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
| Error genérico de registro | `No pudimos crear la cuenta. Inténtalo de nuevo.` |
| Enlace inválido, expirado o reutilizado | `/verification-failed` con `No pudimos verificar tu correo`. |
| Credenciales incorrectas o correo inexistente | `Correo o contraseña incorrectos` |
| Correo sin verificar | `Tu correo aún no está verificado` + enlace a `/register/check-email` |
| Límite de intentos de login | `Demasiados intentos, espera unos minutos.` |
| Error inesperado de login | `No pudimos iniciar sesión. Inténtalo de nuevo.` |
| Sin fila de perfil | `No pudimos cargar tu perfil` (estado controlado, sin detalles técnicos) |
| Logout correcto o fallido | Limpia cookies locales y redirige a `/login` |

## Referencias

- Configuración de correo: [`docs/email-setup.md`](./email-setup.md)
- Decisión de arquitectura de registro y correo: [`docs/adr/0002-autenticacion-y-correo.md`](./adr/0002-autenticacion-y-correo.md)
- Decisión de arquitectura de sesión y rutas: [`docs/adr/0003-proteccion-de-rutas-y-sesion.md`](./adr/0003-proteccion-de-rutas-y-sesion.md)
- Casos de QA de registro: [`docs/qa/test-cases/epic-02-registro.md`](./qa/test-cases/epic-02-registro.md)
- Casos de QA de login y sesión: [`docs/qa/test-cases/epic-02-login.md`](./qa/test-cases/epic-02-login.md)
