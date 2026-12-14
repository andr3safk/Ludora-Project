# ADR 0003: Protección de rutas y sesión

- **Estado:** Aceptada
- **Fecha:** 2026-12-12
- **Historia Jira:** LP-23 (2.2)

## Contexto

Ludora ya permite crear una cuenta y verificar el correo (ADR 0002), pero hasta esta
historia no existía una sesión utilizable: `/login` era un marcador y las rutas del
diario no comprobaban identidad. La historia 2.2 debía añadir login con correo y
contraseña, logout, persistencia de sesión y protección de las rutas privadas sin
instalar dependencias nuevas y manteniendo el presupuesto de $0.

El producto es una app web mobile-first con Next.js 16 (App Router, `src/`), React 19,
Supabase Auth y `@supabase/ssr`. La protección debía cumplir estas condiciones:

- Ninguna ruta privada accesible sin sesión, incluso si faltan las variables de
  Supabase o el proveedor de auth falla.
- No confiar en una sola capa: el proxy de Next.js hace redirecciones tempranas, pero
  no puede ser la única barrera.
- No revelar si un correo existe al iniciar sesión.
- Cerrar la sesión solo en el navegador actual, sin afectar a otros dispositivos.
- No mostrar contenido privado cacheado al volver atrás después del logout.
- Mantener una única fuente de verdad para las rutas privadas y auth-only.

## Decisión

| Tema | Decisión |
| --- | --- |
| Capa de sesión | `src/lib/auth/session.ts`: `getCurrentUser()` memoizado con `cache` y basado en `getClaims()`; `requireUser()` redirige a `/login?next=...`. |
| Comprobación autoritativa | `src/app/(app)/layout.tsx` llama a `requireUser()` en cada petición. Las páginas privadas viven bajo `(app)`. |
| Redirección temprana | El proxy redirige rutas privadas sin sesión y rutas auth-only con sesión. Copia las cookies de la sesión al redirect y añade `Cache-Control: private, no-store`. |
| Fail closed | Si faltan variables de Supabase, el cliente falla o `getClaims()` devuelve error, se trata como sin sesión. Nunca se concede acceso por error. |
| Rutas | `src/lib/auth/routes.ts` declara `PRIVATE_PATH_PREFIXES` (`/diary`, `/search`, `/stats`, `/profile`) y `AUTH_ONLY_PATHS` (`/login`, `/register`). Un test comprueba que toda la navegación compartida es privada. |
| Login | Server action con `loginSchema` (correo válido, contraseña no vacía y máximo 72; sin mínimo de 8), `signInWithPassword` y redirección a `safeNextPath(next)`. |
| Mensajes de login | Credenciales inválidas, `user_banned` y correo inexistente comparten el mismo texto y estado: `Correo o contraseña incorrectos`. |
| Correo sin verificar | Se muestra `Tu correo aún no está verificado` con enlace a `/register/check-email` porque GoTrue valida la contraseña antes de la confirmación. Si esa garantía cambia, se vuelve al mensaje genérico. |
| Logout | Server action enviada por `<form>` POST con `signOut({ scope: "local" })` explícito. Si falla, se limpian las cookies locales y se redirige a `/login`. |
| Caché | Las respuestas privadas llevan `Cache-Control: private, no-store`; el layout privado es dinámico (`force-dynamic`/`connection()`). |
| Rutas públicas | `/`, `/api/health`, `/design`, las rutas de ejemplo de Sentry, `/auth/confirm`, `/register/check-email` y `/verification-failed` siguen sin sesión. |

### Por qué dos capas

El proxy de Next.js es útil para redirigir pronto y refrescar cookies, pero no es una
barrera suficiente: las navegaciones de cliente no siempre pasan por él, los layouts no
se vuelven a renderizar en cada transición y las Server Actions son endpoints públicos.
La comprobación autoritativa se hace en el servidor, en el layout de `(app)`, y cada
página o acción sensible debe volver a validar la identidad que necesita.

`getCurrentUser()` usa `getClaims()` y no `getSession()`: la segunda solo lee la cookie
y no verifica la firma del JWT. Cualquier excepción, error o ausencia de `claims.sub`
se convierte en `null`; `requireUser()` redirige. El proxy hace lo mismo para las rutas
privadas y deja pasar las públicas, sin conceder acceso por error.

### Login y anti-enumeración

El login no aplica la política de contraseña del registro. Una cuenta existente puede
tener una contraseña creada con otras reglas y no se debe rechazar antes de preguntar a
Supabase. El esquema de login solo exige correo válido, contraseña no vacía y máximo 72
caracteres.

Los errores esperados de credenciales no se envían a Sentry. Se registran con
`logger.warn` sin correo ni contraseña. Los errores inesperados sí se reportan, pero con
un mensaje genérico y sin datos personales.

### Logout local

`signOut({ scope: "local" })` cierra la sesión del navegador actual. El valor por
defecto del cliente JavaScript es `global`, que cerraría también las sesiones de otros
dispositivos; no es el comportamiento deseado para un botón de logout normal. La acción
limpia además las cookies locales de Supabase y las del registro pendiente aunque
`signOut` falle, y redirige siempre a `/login`.

El access token ya emitido sigue siendo válido hasta que expire. Es un riesgo aceptado
y documentado: no existe una lista de revocación propia y las operaciones sensibles
deben volver a validar la sesión en el servidor.

## Alternativas consideradas

- **Proteger solo con el proxy:** descartado. No cubre navegaciones de cliente y no es
  la capa autoritativa; además, el proxy no debe ser el único punto de fallo.
- **Proteger página por página:** descartado. Es fácil olvidar una ruta nueva y repite
  la comprobación. El layout de `(app)` y la lista de rutas compartida reducen el riesgo.
- **Usar solo el layout, sin proxy:** descartado. El proxy permite redirigir antes de
  renderizar y refrescar cookies, lo que mejora la experiencia y evita trabajo inútil.
- **Librerías de terceros para sesión/rutas:** descartadas. Añaden dependencias y
  abstracciones para un problema que Next.js y Supabase ya resuelven.
- **Logout global por defecto:** descartado. Cerraría la sesión en todos los
  dispositivos y sorprendería a la persona usuaria; si se necesita, será una acción
  explícita y confirmada.
- **Mensaje específico para cualquier error de login:** descartado por anti-enumeración.
  Solo se usa para correo sin verificar, donde la evidencia indica que no revela nada
  adicional.
- **Guardar la contraseña en el estado del formulario:** descartado. La acción devuelve
  el correo, nunca la contraseña.
- **Confiar en RLS para el perfil:** insuficiente. Drizzle se conecta con un rol que se
  salta RLS; la consulta debe filtrar por el `id` de la sesión.

## Consecuencias

**Positivas:**

- Las rutas privadas están protegidas en servidor incluso sin variables de Supabase.
- El login no revela si un correo existe y conserva el destino original de forma segura.
- El logout no afecta a otros dispositivos y limpia el estado local aunque falle la
  revocación remota.
- La lista única de rutas y el test de navegación reducen el riesgo de olvidar una ruta.
- La documentación y los casos de QA cubren los flujos con y sin sesión.

**Riesgos y mitigaciones:**

| Riesgo | Mitigación |
| --- | --- |
| Un access token ya emitido sigue válido hasta expirar | Cookies `HttpOnly`, expiración corta del token y validación con `getClaims()` en operaciones sensibles. Documentado como riesgo aceptado. |
| Añadir una ruta privada fuera de `(app)` o sin `PRIVATE_PATH_PREFIXES` | Test de sincronía con `src/config/navigation.ts`; revisión de seguridad al añadir rutas. |
| El orden de comprobación de GoTrue cambia y `email_not_confirmed` se vuelve un oráculo | Volver al mensaje genérico y retirar el enlace específico; revisar al actualizar Supabase Auth. |
| El perfil no existe o la consulta Drizzle falla | Estado controlado `No pudimos cargar tu perfil`; la consulta filtra por `user.id` y no muestra detalles técnicos. |
| La caché del navegador muestra una página privada tras el logout | `Cache-Control: private, no-store`; QA manual del botón Atrás en los navegadores soportados. |
| El proxy y el layout se desincronizan | `requireUser()` es la comprobación autoritativa; el proxy solo adelanta la redirección. |
| Logs o Sentry reciben datos personales | `logger.warn` para credenciales esperadas, `logger.error` genérico para fallos inesperados y `sendDefaultPii: false`. |

## Cuándo revisar esta decisión

- Si se añade una ruta privada nueva o cambia la navegación compartida.
- Si se implementa recuperación de contraseña (2.3) o login social (2.4).
- Si se necesita cerrar sesión en todos los dispositivos o revocar tokens ya emitidos.
- Si Supabase Auth cambia `getClaims()`, `signInWithPassword` o el orden de
  `email_not_confirmed`.
- Si se adopta un dominio propio, una CDN o una política de caché distinta.
- En una revisión de seguridad o al cerrar la fase 1.
