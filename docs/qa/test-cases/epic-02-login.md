# Casos de prueba — Épica 2: Inicio de sesión, sesión y rutas privadas

**Resumen:** 19 casos (`TC-AUTH-021` a `TC-AUTH-039`); todos en estado `Pendiente`.
No hay evidencia de ejecución todavía.

**Historia cubierta:** Épica 2 · Historia 2.2 — Inicio de sesión, cierre de sesión,
sesión persistente y protección de rutas privadas (LP-23).

**Entorno de referencia:** staging (`develop` en Vercel Preview) salvo que el caso
indique local. En todos los casos se anota el `commit` que devuelve `GET /api/health`.

**Datos de prueba:**

- `BASE_URL`: `http://localhost:3000` o la URL de Preview de staging (`<staging-url>`).
- `ALIAS`: `<alias>@example.com` (alias desechable, nunca un correo personal).
- `USERNAME`: `<username-qa>` (3–20 caracteres, minúsculas, números o `_`).
- `PASSWORD`: una contraseña de prueba válida de 8–72 caracteres, distinta del correo
  y del username. No se registra en la evidencia.
- Una cuenta verificada (`ALIAS` + `PASSWORD`).
- Una cuenta creada pero sin confirmar, si el entorno permite desactivar temporalmente
  la confirmación o crear el usuario desde el dashboard.
- Acceso al dashboard de Supabase para comprobar usuarios, perfiles y sesiones.
- Acceso a los logs del entorno y a Sentry para el caso de datos personales.
- Configuración de referencia: [`docs/auth.md`](../../auth.md) y
  [`docs/email-setup.md`](../../email-setup.md).

**Regla de evidencia:** no se marca un caso como `Pasado` sin ejecutarlo y adjuntar
captura, transcripción o archivo de evidencia. Los flujos con sesión real no están
automatizados en Playwright; no se inventan resultados.

---

## TC-AUTH-021 — Login correcto con correo verificado

**Historia de Jira:** Épica 2 · Historia 2.2 — Inicio de sesión (LP-23).

**Título:** Una persona con correo verificado inicia sesión y llega al diario.

**Tipo:** E2E / Funcional.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado y `PASSWORD` correcta.
- Sesión o permisos: sin sesión inicial.
- Configuración especial: ninguna.

**Pasos:**

1. Abrir `/login`.
2. Escribir `ALIAS` en «Correo electrónico» y `PASSWORD` en «Contraseña».
3. Pulsar «Iniciar sesión».
4. Comprobar la URL y el contenido de `/diary`.
5. Recargar la página.

**Resultado esperado:**

- El botón muestra «Iniciando sesión…» mientras la acción está pendiente.
- La URL final es `/diary` (o el `next` válido indicado).
- `/diary` muestra el contenido privado y no vuelve a pedir login.
- La contraseña no aparece en la URL, en el HTML ni en los logs.
- Al recargar, la sesión sigue activa.

**Automatizable:** Sí; el caso con sesión real queda para QA manual en esta historia.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-022 — Contraseña incorrecta y correo inexistente

**Historia de Jira:** Épica 2 · Historia 2.2 — Inicio de sesión (LP-23).

**Título:** Los errores de credenciales no revelan si el correo existe.

**Tipo:** Seguridad / Funcional.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado; `<alias-inexistente>@example.com` sin cuenta.
- Sesión o permisos: sin sesión.
- Configuración especial: ninguna.

**Pasos:**

1. Abrir `/login`.
2. Intentar entrar con `ALIAS` y una contraseña incorrecta.
3. Anotar el texto, el código de estado visible y el comportamiento.
4. Repetir con `<alias-inexistente>@example.com` y cualquier contraseña.
5. Comparar ambas respuestas.

**Resultado esperado:**

- Los dos intentos muestran exactamente `Correo o contraseña incorrectos`.
- El mismo estado visual y el mismo tratamiento; no hay pistas sobre la existencia del
  correo ni sobre si la contraseña era la correcta.
- La contraseña no se conserva en el estado del servidor ni se registra.
- No se envía un error de credenciales a Sentry.

**Automatizable:** Parcialmente; la comparación de respuestas se hace en QA manual.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-023 — Correo sin verificar

**Historia de Jira:** Épica 2 · Historia 2.2 — Inicio de sesión (LP-23).

**Título:** Un correo sin verificar muestra un mensaje específico y permite reenviar.

**Tipo:** Funcional / Correo.

**Prioridad:** P2.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: cuenta con `ALIAS` creada pero sin confirmar.
- Sesión o permisos: sin sesión.
- Configuración especial: confirmación de correo activa o usuario creado sin confirmar.

**Pasos:**

1. Abrir `/login`.
2. Introducir `ALIAS` y la contraseña correcta.
3. Comprobar el mensaje y el enlace mostrados.
4. Abrir el enlace de reenvío.
5. Comprobar el correo pendiente y solicitar un reenvío.

**Resultado esperado:**

- Se muestra `Tu correo aún no está verificado` y un enlace a
  `/register/check-email`.
- La acción guarda el correo pendiente en la cookie temporal; no se muestra el correo
  en claro ni se incluye en la URL.
- `/register/check-email` muestra el correo enmascarado y permite reenviar.
- El reenvío responde con el mensaje neutro y respeta el cooldown.
- No se crea sesión ni se concede acceso a `/diary`.

**Automatizable:** No sin una cuenta sin verificar; QA manual.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-024 — Campos vacíos y foco del primer error

**Historia de Jira:** Épica 2 · Historia 2.2 — Inicio de sesión (LP-23).

**Título:** El formulario valida en cliente, anuncia el resumen y enfoca el primer campo.

**Tipo:** Accesibilidad / Funcional.

**Prioridad:** P2.

**Precondiciones:**

- Entorno: local o staging.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: ninguno.
- Sesión o permisos: sin sesión.
- Configuración especial: ninguna.

**Pasos:**

1. Abrir `/login`.
2. Pulsar «Iniciar sesión» sin escribir nada.
3. Revisar el resumen de errores y el foco.
4. Escribir solo el correo y volver a enviar.
5. Escribir solo la contraseña y volver a enviar.

**Resultado esperado:**

- Aparece un bloque `role="alert"` con «Revisa los datos del formulario.» y los errores
  de correo y contraseña.
- El foco va al primer campo inválido: `#email` en el primer caso y `#password` cuando
  solo falta la contraseña.
- Los campos tienen `aria-invalid` y `aria-describedby` correctos.
- No se llama a Supabase con datos incompletos.

**Automatizable:** Sí; Playwright cubre el caso vacío sin sesión real.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-025 — Ruta privada sin sesión

**Historia de Jira:** Épica 2 · Historia 2.2 — Protección de rutas (LP-23).

**Título:** Las rutas privadas redirigen a login conservando el destino.

**Tipo:** Seguridad / E2E.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging o local, con y sin variables de Supabase para la prueba fail closed.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: ninguno.
- Sesión o permisos: sin sesión.
- Configuración especial: probar también un arranque sin variables públicas.

**Pasos:**

1. Abrir `/diary`, `/search`, `/stats` y `/profile` sin sesión.
2. Anotar la URL de destino y el parámetro `next`.
3. Repetir con una ruta anidada, por ejemplo `/stats/2026?tab=mes`.
4. Revisar las cabeceras de respuesta de una ruta privada.

**Resultado esperado:**

- Cada ruta redirige a `/login` con `next` igual a la ruta original, incluida la query.
- Sin variables de Supabase también redirige a login; no se concede acceso.
- Las respuestas privadas incluyen `Cache-Control: private, no-store`.
- `/login` no entra en un bucle de redirección.

**Automatizable:** Sí; Playwright cubre las cuatro rutas.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-026 — Volver a la ruta original después del login

**Historia de Jira:** Épica 2 · Historia 2.2 — Inicio de sesión (LP-23).

**Título:** El login respeta el destino seguro solicitado.

**Tipo:** Funcional / E2E.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado y `PASSWORD`.
- Sesión o permisos: sin sesión.
- Configuración especial: ninguna.

**Pasos:**

1. Abrir `/stats?year=2026` sin sesión.
2. Comprobar que se llega a `/login?next=...`.
3. Iniciar sesión con `ALIAS` y `PASSWORD`.
4. Comprobar la URL final.

**Resultado esperado:**

- Después del login se llega a `/stats?year=2026`, no a `/diary`.
- El `next` se revalida en el servidor; no se acepta un destino externo.
- La página privada carga con la sesión creada.

**Automatizable:** Parcialmente; el login real es manual.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-027 — Parámetro `next` malicioso

**Historia de Jira:** Épica 2 · Historia 2.2 — Protección de rutas (LP-23).

**Título:** El login ignora destinos externos y protocol-relative.

**Tipo:** Seguridad.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: local o staging.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado y `PASSWORD`.
- Sesión o permisos: sin sesión.
- Configuración especial: ninguna.

**Pasos:**

1. Abrir `/login?next=//evil.example`.
2. Repetir con `/login?next=https://evil.example`,
   `/login?next=%2F%5Cevil.example` y `/login?next=javascript:alert(1)`.
3. Revisar el campo oculto `next` y el aviso «Inicia sesión para continuar».
4. Iniciar sesión y comprobar la URL final.

**Resultado esperado:**

- El campo oculto `next` contiene `/diary` o una ruta interna segura, nunca el valor
  malicioso.
- No se muestra «Inicia sesión para continuar» para un `next` inválido.
- Después del login se permanece en el origen de Ludora; no hay open redirect.
- El navegador no ejecuta `javascript:`.

**Automatizable:** Sí para el estado del formulario; el login real es manual.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-028 — Con sesión, login y registro llevan al diario

**Historia de Jira:** Épica 2 · Historia 2.2 — Protección de rutas (LP-23).

**Título:** Las rutas auth-only se cierran cuando ya hay sesión.

**Tipo:** Funcional / E2E.

**Prioridad:** P2.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: sesión iniciada con `ALIAS`.
- Sesión o permisos: con sesión.
- Configuración especial: ninguna.

**Pasos:**

1. Iniciar sesión.
2. Abrir `/login`.
3. Abrir `/register`.
4. Abrir `/register/check-email`.

**Resultado esperado:**

- `/login` y `/register` redirigen a `/diary`.
- `/register/check-email` sigue siendo accesible como ruta pública.
- No se producen bucles de redirección.

**Automatizable:** Parcialmente; el login real es manual.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-029 — Cerrar sesión desde sidebar y perfil

**Historia de Jira:** Épica 2 · Historia 2.2 — Cierre de sesión (LP-23).

**Título:** El logout funciona por POST y limpia la sesión local.

**Tipo:** Funcional / Seguridad.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: sesión iniciada con `ALIAS`.
- Sesión o permisos: con sesión.
- Configuración especial: ventana de escritorio de al menos 768 px y móvil de 360 px.

**Pasos:**

1. En escritorio, iniciar sesión y pulsar «Cerrar sesión» en la barra lateral.
2. Comprobar la URL y las cookies.
3. Intentar abrir `/diary` de nuevo.
4. Repetir en móvil desde `/profile`.

**Resultado esperado:**

- El botón es un `<form>` con POST; no hay enlace GET de logout.
- Se redirige a `/login`.
- Las cookies de sesión de Supabase ya no están presentes.
- `/diary` vuelve a redirigir a login.
- El botón muestra «Cerrando sesión…» mientras está pendiente.

**Automatizable:** Parcialmente; requiere sesión real.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-030 — Botón Atrás después del logout

**Historia de Jira:** Épica 2 · Historia 2.2 — Cierre de sesión (LP-23).

**Título:** El historial no muestra contenido privado cacheado tras cerrar sesión.

**Tipo:** Seguridad / Regresión.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: sesión iniciada con `ALIAS` y al menos una entrada visible en
  `/diary` (o contenido privado de prueba).
- Sesión o permisos: con sesión; después, sin sesión.
- Configuración especial: navegador con caché normal, no modo incógnito.

**Pasos:**

1. Iniciar sesión y abrir `/diary` o `/profile`.
2. Cerrar sesión.
3. Pulsar el botón Atrás del navegador.
4. Recargar si el navegador muestra una página del historial.
5. Revisar `Cache-Control` de la respuesta privada.

**Resultado esperado:**

- No se muestra contenido privado con la sesión cerrada; se redirige a `/login` o el
  navegador pide recargar.
- La respuesta privada lleva `Cache-Control: private, no-store`.
- No se puede recuperar el contenido desde el historial sin volver a iniciar sesión.

**Automatizable:** No de forma fiable en todos los navegadores; QA manual.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-031 — La sesión persiste al recargar

**Historia de Jira:** Épica 2 · Historia 2.2 — Persistencia de sesión (LP-23).

**Título:** Una recarga no cierra la sesión.

**Tipo:** Funcional.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado y `PASSWORD`.
- Sesión o permisos: con sesión recién iniciada.
- Configuración especial: ninguna.

**Pasos:**

1. Iniciar sesión.
2. Recargar `/diary` con F5 o Ctrl/Cmd+R.
3. Navegar a `/profile` y recargar.
4. Esperar unos minutos y repetir.

**Resultado esperado:**

- La sesión sigue activa tras cada recarga.
- El proxy refresca las cookies cuando hace falta.
- No se redirige a `/login` mientras el refresh token siga vigente.

**Automatizable:** Parcialmente; requiere sesión real.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-032 — La sesión persiste al cerrar y reabrir el navegador

**Historia de Jira:** Épica 2 · Historia 2.2 — Persistencia de sesión (LP-23).

**Título:** La sesión sobrevive al cierre y reapertura del navegador.

**Tipo:** Funcional.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado y `PASSWORD`.
- Sesión o permisos: con sesión.
- Configuración especial: mismo perfil de navegador, no incógnito; no cerrar sesión.

**Pasos:**

1. Iniciar sesión y confirmar `/diary`.
2. Cerrar todas las ventanas del navegador.
3. Abrir el navegador de nuevo y visitar `/diary`.
4. Comprobar las cookies de sesión.

**Resultado esperado:**

- La sesión sigue activa y `/diary` carga sin pedir login.
- Las cookies de `@supabase/ssr` persisten en el perfil del navegador.
- Si el refresh token expiró o fue revocado, se redirige a `/login` sin error técnico.

**Automatizable:** No; QA manual.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-033 — Dos pestañas después del logout

**Historia de Jira:** Épica 2 · Historia 2.2 — Cierre de sesión (LP-23).

**Título:** La segunda pestaña pierde acceso al navegar después del logout.

**Tipo:** Funcional / Seguridad.

**Prioridad:** P2.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado y `PASSWORD`.
- Sesión o permisos: con sesión en dos pestañas.
- Configuración especial: misma ventana y mismo perfil de navegador.

**Pasos:**

1. Iniciar sesión en la pestaña A.
2. Abrir `/diary` en la pestaña B.
3. Cerrar sesión en la pestaña A.
4. En la pestaña B, navegar a `/profile` o recargar.
5. Comprobar la sesión en la pestaña B.

**Resultado esperado:**

- La pestaña B no conserva acceso privado en la siguiente navegación o petición.
- Se redirige a `/login` sin contenido privado cacheado.
- No se muestra un error técnico ni se reutiliza la sesión cerrada.

**Automatizable:** Parcialmente; QA manual con dos pestañas.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-034 — El logout local no cierra otro navegador

**Historia de Jira:** Épica 2 · Historia 2.2 — Cierre de sesión (LP-23).

**Título:** `signOut({ scope: "local" })` solo afecta al navegador actual.

**Tipo:** Funcional / Seguridad.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging o local con Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado y `PASSWORD`.
- Sesión o permisos: la misma cuenta en dos navegadores o perfiles distintos.
- Configuración especial: ninguno de los dos es incógnito.

**Pasos:**

1. Iniciar sesión con la misma cuenta en el navegador A y en el navegador B.
2. Cerrar sesión solo en A.
3. Comprobar `/diary` en A.
4. Comprobar `/diary` en B y recargar.
5. Revisar las sesiones en el dashboard de Supabase.

**Resultado esperado:**

- A queda sin sesión y va a `/login`.
- B conserva la sesión y puede seguir navegando; no se cierra por el logout de A.
- El refresh token de B no se revoca por un logout local.
- No se usa un logout global por accidente.

**Automatizable:** No; QA manual con dos navegadores.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-035 — Límite de intentos de login

**Historia de Jira:** Épica 2 · Historia 2.2 — Inicio de sesión (LP-23).

**Título:** El límite de intentos muestra un mensaje controlado.

**Tipo:** Seguridad / Funcional.

**Prioridad:** P2.

**Precondiciones:**

- Entorno: local o staging con el rate limit de Supabase configurado.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado y una contraseña incorrecta.
- Sesión o permisos: sin sesión.
- Configuración especial: conocer el límite del entorno para no bloquear a otras
  personas; usar una ventana de prueba aislada.

**Pasos:**

1. Repetir intentos fallidos de login hasta alcanzar el límite.
2. Anotar el mensaje y el comportamiento.
3. Repetir con un correo inexistente, si el límite es por IP.
4. Esperar a que se libere el límite y volver a intentar.

**Resultado esperado:**

- Se muestra `Demasiados intentos, espera unos minutos.`.
- No se revela si el correo existe.
- No se envía el rate limit a Sentry como error inesperado.
- Al liberarse el límite, el login vuelve a funcionar.

**Automatizable:** No; QA manual con control del entorno.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-036 — Teclado y lector de pantalla

**Historia de Jira:** Épica 2 · Historia 2.2 — Accesibilidad (LP-23).

**Título:** El login y el logout son operables con teclado y lector de pantalla.

**Tipo:** Accesibilidad.

**Prioridad:** P2.

**Precondiciones:**

- Entorno: local o staging.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: ninguno para el formulario; `ALIAS` para el logout.
- Sesión o permisos: sin sesión para el formulario; con sesión para el logout.
- Configuración especial: lector de pantalla disponible (NVDA, VoiceOver o similar).

**Pasos:**

1. Recorrer `/login` solo con Tab.
2. Activar «Mostrar contraseña» y «Ocultar contraseña» con teclado.
3. Enviar vacío y escuchar el resumen de errores y el foco.
4. Iniciar sesión y recorrer el botón «Cerrar sesión» en sidebar y perfil.
5. Comprobar nombres accesibles y estados anunciados.

**Resultado esperado:**

- Todos los controles reciben foco visible y tienen nombre accesible.
- El botón de mostrar/ocultar anuncia su estado y controla el campo correcto.
- El resumen `role="alert"` se anuncia; el foco va al primer campo inválido.
- El estado pendiente se anuncia sin perder el foco de forma errática.
- El logout se puede activar con Enter o Espacio.

**Automatizable:** Parcialmente; la lectura de pantalla es manual.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-037 — Responsive y temas en login, logout y perfil

**Historia de Jira:** Épica 2 · Historia 2.2 — UI (LP-23).

**Título:** Login, logout y perfil se ven bien en móvil, tablet y escritorio, en claro y
oscuro.

**Tipo:** Responsive / UI.

**Prioridad:** P2.

**Precondiciones:**

- Entorno: local o staging.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS` verificado para el perfil.
- Sesión o permisos: sin sesión para login; con sesión para perfil.
- Configuración especial: DevTools con anchos de 360, 768 y 1280 px.

**Pasos:**

1. Abrir `/login` en 360, 768 y 1280 px, en claro y oscuro.
2. Comprobar que no hay scroll horizontal y que los campos y botones se ven completos.
3. Iniciar sesión y revisar `/profile` en los mismos anchos y temas.
4. Comprobar el botón de logout en sidebar (md+) y en perfil (móvil).
5. Revisar contraste y tokens semánticos.

**Resultado esperado:**

- No hay scroll horizontal ni texto cortado en 360, 768 o 1280 px.
- Los objetivos táctiles miden al menos 44 px.
- El botón de logout no aparece en la barra inferior móvil.
- Los colores usan tokens del sistema; el texto sobre naranja es legible.
- Claro y oscuro mantienen contraste y foco visible.

**Automatizable:** Parcialmente; revisión visual manual.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-038 — Sin datos personales en logs ni Sentry

**Historia de Jira:** Épica 2 · Historia 2.2 — Privacidad (LP-23).

**Título:** Los logs y Sentry no reciben correo, contraseña ni tokens.

**Tipo:** Seguridad / Privacidad.

**Prioridad:** P1.

**Precondiciones:**

- Entorno: staging con logger y Sentry configurados, o local con la misma configuración.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: `ALIAS`, `PASSWORD` incorrecta y un intento con correo inexistente.
- Sesión o permisos: sin sesión.
- Configuración especial: acceso a los logs del servidor y a Sentry.

**Pasos:**

1. Provocar credenciales incorrectas y correo inexistente.
2. Provocar un correo sin verificar si es posible.
3. Provocar un error inesperado controlado (por ejemplo, deshabilitar temporalmente una
   variable en un entorno de prueba, sin tocar producción).
4. Buscar en logs y Sentry el correo, la contraseña, tokens, cookies y `token_hash`.
5. Revisar la redacción y la ausencia de query strings sensibles.

**Resultado esperado:**

- Los fallos esperados de credenciales solo dejan un `warn` sin datos personales.
- Los errores inesperados se reportan a Sentry con mensaje genérico y sin PII.
- No aparecen correo, contraseña, tokens, cookies ni enlaces de verificación.
- La contraseña nunca se devuelve en el estado del formulario ni se incluye en la URL.
- `sendDefaultPii` sigue desactivado y `beforeSend` limpia datos sensibles.

**Automatizable:** No; QA manual con acceso a logs y Sentry.

**Estado:** `Pendiente`.

**Evidencia:** —

---

## TC-AUTH-039 — Rutas públicas con y sin sesión

**Historia de Jira:** Épica 2 · Historia 2.2 — Protección de rutas (LP-23).

**Título:** Las rutas públicas siguen accesibles y `/design` mantiene su bloqueo en
producción.

**Tipo:** Regresión / Seguridad.

**Prioridad:** P2.

**Precondiciones:**

- Entorno: local o staging; si se prueba producción, `/design` debe devolver 404.
- Rama o commit: el indicado por `GET /api/health`.
- Datos de prueba: ninguno.
- Sesión o permisos: sin sesión y, después, con sesión.
- Configuración especial: ninguna.

**Pasos:**

1. Sin sesión, abrir `/api/health`, `/design`, `/register`, `/register/check-email`,
   `/verification-failed` y `/auth/confirm` (sin token).
2. Repetir con sesión.
3. Comprobar que `/design` solo responde en local/preview y devuelve 404 en producción.
4. Comprobar que `/api/health` no pasa por la redirección de rutas privadas.

**Resultado esperado:**

- `/api/health` responde 200 y no requiere sesión.
- `/design` responde en dev/preview y 404 en producción, como está documentado.
- `/register` y `/register/check-email` son accesibles sin sesión.
- `/verification-failed` y `/auth/confirm` no redirigen por falta de sesión.
- Con sesión, las rutas públicas siguen funcionando; solo `/login` y `/register`
  redirigen a `/diary`.

**Automatizable:** Sí para el caso sin sesión; la producción se verifica aparte.

**Estado:** `Pendiente`.

**Evidencia:** —
