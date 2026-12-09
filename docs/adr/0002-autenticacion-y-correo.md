# ADR 0002: Autenticación y correo

- **Estado:** Aceptada
- **Fecha:** 2026-12-08
- **Historia Jira:** LP-22 (2.1)

## Contexto

Ludora necesita que una persona pueda crear una cuenta, verificar su correo y tener un
perfil público único antes de usar el diario. El producto es una app web mobile-first,
con presupuesto de $0 y una sola persona manteniéndola. El [ADR 0001](./0001-stack-tecnologico.md)
ya eligió Supabase (Postgres + Auth) como base de datos y autenticación.

El registro debe cumplir estas condiciones:

- No revelar si un correo ya está registrado (anti-enumeración).
- No dejar usuarios de Auth sin perfil si falla la creación del perfil.
- Tener un username único y público, válido para `/@username`.
- Usar una contraseña razonable sin reglas de complejidad que empeoren la experiencia.
- Confirmar el correo con un enlace que funcione en la app.
- Costar $0 en staging.

El SMTP integrado de Supabase no permite probar el flujo real: envía 2 correos por
hora, solo a miembros del equipo y, en proyectos gratuitos nuevos, bloquea la edición
de plantillas.

## Decisión

| Tema | Decisión |
| --- | --- |
| Autenticación | Supabase Auth con correo y contraseña. La verificación de correo es obligatoria. |
| Perfil | Se crea con un trigger `after insert` en `auth.users`, en la misma transacción que el alta. |
| Anti-enumeración | Registro y reenvío responden con mensajes neutros, exista o no la cuenta. |
| Username | Único, público, `^[a-z0-9_]{3,20}$`, normalizado a minúsculas y con lista de reservados. |
| Contraseña | 8–72 caracteres, sin complejidad forzada; no puede ser igual al correo ni al username. |
| Confirmación | `/auth/confirm` acepta `token_hash` + `type` (`verifyOtp`) y `code` (`exchangeCodeForSession`). |
| Correo | Brevo en plan gratuito (300 correos al día) como SMTP propio de Supabase. |

Detalles operativos:

- El trigger `public.handle_new_user()` es `security definer`, usa `search_path = ''`
  y tiene `EXECUTE` revocado a los roles de API.
- Si falta el username o se viola el `CHECK`/`UNIQUE`, el `INSERT` del perfil falla y
  revierte el alta completa en `auth.users`.
- La app comprueba el username antes de `signUp` para dar feedback rápido, pero la
  garantía es la restricción de la base de datos.
- El enlace de confirmación se construye con el origen real de la petición
  (`x-forwarded-host` / `x-forwarded-proto`) y apunta a `/auth/confirm`.
- `next` se valida con `safeNextPath`: solo rutas internas; el fallback es `/diary`.
- En servidor y proxy se usa `getClaims()`; nunca `getSession()` para autorizar.
- Las credenciales SMTP viven solo en el dashboard de Supabase. La app no las lee.

La lista de usernames reservados está en `src/features/auth/reserved-usernames.ts` y
cubre el criterio de LP-22 completo, incluidas las variantes en español (`soporte`,
`ayuda`, `registro`, `ajustes`, `perfil`, `diario`, `buscar`, `estadisticas`, `www`).

## Alternativas consideradas

- **SMTP integrado de Supabase:** descartado para operar. 2 correos por hora, solo al
  equipo y plantillas bloqueadas en proyectos gratuitos nuevos; no sirve para pruebas
  con alias ni para personas fuera del equipo.
- **Resend como SMTP gratuito:** descartado. Su plan gratuito exige un dominio propio
  para enviar a destinatarios que no sean la propia cuenta.
- **Auth0, Clerk o Firebase Auth:** descartados por costo, complejidad y duplicación
  con Supabase, que ya aporta Postgres y RLS.
- **Autenticación propia:** descartada por riesgo de seguridad y tiempo de
  mantenimiento.
- **Crear el perfil desde la app después de `signUp`:** descartado. Un fallo entre el
  alta y el `INSERT` deja usuarios de Auth sin perfil; el trigger lo hace atómico.
- **Username opcional o solo `display_name`:** descartado. Las rutas públicas y los
  enlaces necesitan un identificador estable y único.
- **Contraseñas con mayúscula, número y símbolo obligatorios:** descartado. La longitud
  aporta más que la composición y evita fricción; la política se limita a 8–72.
- **Solo magic link:** descartado para el MVP. Sigue dependiendo del correo y no aporta
  una ventaja clara frente a contraseña + verificación.
- **OAuth desde el primer día:** pospuesto. Añade proveedores y flujos que no son
  necesarios para cerrar el registro.

## Consecuencias

**Positivas:**

- Correos verificados y un perfil consistente desde el primer registro.
- El trigger evita usuarios huérfanos y centraliza la creación del perfil.
- Los mensajes neutros reducen la enumeración de correos.
- El flujo funciona con el plan gratuito de Supabase y de Brevo.
- `/auth/confirm` acepta tanto el enlace por defecto de Supabase como una plantilla
  propia con `token_hash`.

**Riesgos y mitigaciones:**

| Riesgo | Mitigación |
| --- | --- |
| Brevo limita a 300 correos al día | Vigilar el consumo; definir espera, cambio de proveedor o plan superior si se supera. |
| El remitente actual es una cuenta personal visible | Cambiarlo por una cuenta dedicada antes de invitar a personas fuera del círculo cercano. |
| Sin dominio propio, la entrega puede caer en spam | Configurar SPF, DKIM y DMARC cuando exista dominio; revisar spam en QA. |
| Supabase limita a 30 correos por hora con SMTP propio | Ajustar el rate limit y monitorear los envíos. |
| El flujo PKCE falla si el enlace se abre en otro navegador | Documentar la limitación; migrar la plantilla a `token_hash`; permitir solicitar un enlace nuevo. |
| El trigger falla si el alta no envía `username` (por ejemplo, desde el dashboard) | La app siempre lo envía; al crear usuarios a mano, añadir el metadata; el fallo revierte el alta. |
| La SMTP key se filtra | Revocarla en Brevo, generar otra y actualizarla en Supabase; nunca guardarla en el repo. |
| Las rutas privadas todavía no exigen sesión | La protección de `/diary` llega con el login de la historia 2.2; hasta entonces no se considera una barrera de acceso. |
| Dependencia de Supabase Auth y Brevo | Mantener el flujo documentado y probar la entrega en staging antes de cada release. |

## Cuándo revisar esta decisión

- Antes de invitar a personas fuera del círculo cercano (remitente dedicado).
- Antes de publicar producción o configurar un dominio propio (SPF, DKIM, DMARC).
- Si se supera la cuota de Brevo o el rate limit de Supabase.
- Si se añaden login, recuperación de contraseña, OAuth o cierre de sesión (historia 2.2).
- Si Supabase cambia el flujo de confirmación o la plantilla de correo.
- Si cambia la ruta pública `/@username` o la lista de usernames reservados.
- En una revisión de seguridad o al cerrar la fase 1.
