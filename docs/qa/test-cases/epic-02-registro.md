# Casos de prueba — Épica 2: Registro y verificación de correo

**Resumen:** 20 casos (`TC-AUTH-001` a `TC-AUTH-020`); todos en estado `Pendiente`.
No hay evidencia de ejecución todavía.

**Historia cubierta:** Épica 2 · Historia 2.1 — Registro con verificación de correo
(LP-22).

**Entorno de referencia:** staging (`develop` en Vercel Preview) salvo que el caso
indique local. En todos los casos se anota el `commit` que devuelve `GET /api/health`.

**Datos de prueba:**

- `BASE_URL`: `http://localhost:3000` o la URL de Preview de staging.
- `ALIAS`: `<alias>@example.com` (alias desechable, nunca un correo personal).
- `USERNAME`: `<username-qa>` (3–20 caracteres, minúsculas, números o `_`).
- `PASSWORD`: una contraseña de prueba válida de 8–72 caracteres, distinta del correo
  y del username. No se registra en la evidencia.
- Acceso al dashboard de Supabase para comprobar usuarios y perfiles.
- Acceso a la bandeja del alias y a los logs de Brevo para los casos de correo.
- Configuración de referencia: [`docs/email-setup.md`](../../email-setup.md) y
  [`docs/auth.md`](../../auth.md).

**Estados:** todos los casos están en `Pendiente`; la evidencia queda vacía hasta que
se ejecuten.

## Resumen

| ID | Título | Historia | Tipo | Prioridad | Estado |
| --- | --- | --- | --- | --- | --- |
| TC-AUTH-001 | Registro y verificación exitosos | 2.1 | E2E / Funcional | P1 | Pendiente |
| TC-AUTH-002 | Correo duplicado: mensaje neutro y sin cuenta nueva | 2.1 | Funcional / Seguridad | P1 | Pendiente |
| TC-AUTH-003 | Username duplicado | 2.1 | Funcional | P1 | Pendiente |
| TC-AUTH-004 | Username inválido por formato o longitud | 2.1 | Funcional | P2 | Pendiente |
| TC-AUTH-005 | Username reservado | 2.1 | Funcional / Seguridad | P2 | Pendiente |
| TC-AUTH-006 | Contraseña corta | 2.1 | Funcional | P2 | Pendiente |
| TC-AUTH-007 | Contraseña igual al correo | 2.1 | Funcional / Seguridad | P2 | Pendiente |
| TC-AUTH-008 | Contraseña igual al username | 2.1 | Funcional / Seguridad | P2 | Pendiente |
| TC-AUTH-009 | Campos vacíos y foco en el primer error | 2.1 | Funcional / A11y | P2 | Pendiente |
| TC-AUTH-010 | Doble envío del formulario | 2.1 | Funcional | P2 | Pendiente |
| TC-AUTH-011 | Enlace expirado o reutilizado | 2.1 | Funcional / Seguridad | P2 | Pendiente |
| TC-AUTH-012 | Enlace abierto en otro navegador | 2.1 | Funcional / Seguridad | P2 | Pendiente |
| TC-AUTH-013 | `next` malicioso no saca del sitio | 2.1 | Seguridad / E2E | P1 | Pendiente |
| TC-AUTH-014 | Reenvío con enfriamiento y estado sin registro | 2.1 | Funcional | P2 | Pendiente |
| TC-AUTH-015 | Límite de peticiones y mensaje de espera | 2.1 | Funcional / Seguridad | P2 | Pendiente |
| TC-AUTH-016 | Teclado y lector de pantalla | 2.1 | Accesibilidad | P1 | Pendiente |
| TC-AUTH-017 | Responsive 360, 768 y 1280 px en claro y oscuro | 2.1 | Responsive | P2 | Pendiente |
| TC-AUTH-018 | Sin PII en logs ni en Sentry | 2.1 | Seguridad / Observabilidad | P1 | Pendiente |
| TC-AUTH-019 | Entrega del correo, remitente y nombre | 2.1 | Funcional / E2E | P1 | Pendiente |
| TC-AUTH-020 | Perfil creado por el trigger y rollback del alta | 2.1 | Datos / Integración | P1 | Pendiente |

---

## TC-AUTH-001 — Registro y verificación exitosos

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** E2E / Funcional.
- **Prioridad:** P1.
- **Precondiciones:** staging con LP-22 desplegado; Confirm email en ON; SMTP de Brevo configurado y remitente verificado; el alias no debe existir en Supabase.
- **Datos de prueba:** `BASE_URL`, `ALIAS`, `USERNAME`, `PASSWORD`; acceso a la bandeja del alias y al dashboard de Supabase.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Abrir `$BASE_URL/register` y rellenar correo, username y contraseña válidos. | Los tres campos aceptan los datos; el botón dice “Crear cuenta”. |
| 2 | Pulsar “Crear cuenta”. | El botón pasa a “Creando cuenta…” y se deshabilita; no hay errores visibles. |
| 3 | Revisar la URL y el contenido. | Redirige a `/register/check-email`; aparece “Revisa tu correo” y el mensaje neutro; el correo se muestra enmascarado. |
| 4 | Abrir la bandeja del alias y revisar el correo. | El correo llega (o está en spam) con remitente `<correo-remitente>`, nombre “Ludora” y un enlace de confirmación. |
| 5 | Abrir el enlace en el mismo navegador. | Pasa por `/auth/confirm`, se crea la sesión y redirige a `/diary`. |
| 6 | Recargar `/diary` y navegar a otra ruta. | La sesión persiste; no se vuelve a pedir el registro. |
| 7 | En Supabase, revisar `Authentication → Users` y `public.profiles`. | El usuario está confirmado y existe un perfil con el mismo `id`, `username` normalizado y `display_name` igual al username. |

**Resultado esperado final:** La cuenta queda creada, el correo verificado y la sesión
activa; el perfil existe y `/diary` carga sin errores.

**¿Automatizable?** Parcial. Playwright puede cubrir el formulario y un enlace de
confirmación de prueba; la recepción real del correo y la revisión en Brevo son
manuales. Archivo previsto: `tests/e2e/register.spec.ts` o un spec nuevo de auth.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-002 — Correo duplicado: mensaje neutro y sin cuenta nueva

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional / Seguridad.
- **Prioridad:** P1.
- **Precondiciones:** existe una cuenta con `ALIAS` (confirmada o pendiente); se puede consultar `Authentication → Users` y `public.profiles`.
- **Datos de prueba:** el mismo `ALIAS` con un `USERNAME` distinto y otra contraseña válida.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Registrar `ALIAS` con el primer username y completar el flujo, o dejarlo pendiente. | La cuenta existe; se conoce el username original. |
| 2 | Borrar las cookies de sesión o usar una ventana privada. | No hay sesión activa. |
| 3 | Abrir `/register` y usar el mismo `ALIAS` con un username nuevo. | El formulario acepta los datos y no muestra un error de correo. |
| 4 | Pulsar “Crear cuenta”. | Redirige a `/register/check-email` con el mismo mensaje neutro que un registro nuevo. |
| 5 | Revisar el texto visible. | No aparece “ya está registrado”, “email exists” ni ninguna pista sobre la existencia de la cuenta. |
| 6 | En Supabase, contar usuarios con `ALIAS` y perfiles con el username nuevo. | Sigue habiendo un solo usuario para el correo y **no** se creó el perfil del username nuevo. |
| 7 | Repetir con una cuenta ya confirmada. | El resultado visible sigue siendo el mismo mensaje neutro y no se crea otra cuenta. |

**Resultado esperado final:** El correo duplicado no crea una cuenta nueva, no crea un
perfil nuevo y no revela si la dirección existe. Si Supabase reenvía un correo al
alias, es un efecto esperado y no cambia el mensaje.

**¿Automatizable?** Parcial. Playwright puede comprobar el mensaje neutro; la
verificación de que no se creó otra cuenta requiere consultar Supabase.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-003 — Username duplicado

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional.
- **Prioridad:** P1.
- **Precondiciones:** existe un perfil con `USERNAME`; el alias nuevo no existe.
- **Datos de prueba:** `USERNAME` existente y `ALIAS` nuevo.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Abrir `/register` y usar el username existente con un alias nuevo. | El campo acepta el texto, pero al enviar no se crea la cuenta. |
| 2 | Pulsar “Crear cuenta”. | El formulario muestra en el campo username “Ese nombre de usuario ya está en uso”. |
| 3 | Revisar la bandeja del alias nuevo. | No se envía correo de confirmación para ese intento. |
| 4 | En Supabase, revisar `Authentication → Users` y `public.profiles`. | No hay usuario nuevo para el alias ni perfil nuevo. |
| 5 | Repetir el intento con mayúsculas (`ADMIN` o el username en mayúsculas). | Se normaliza y se rechaza igual; el mensaje es el mismo. |

**Resultado esperado final:** El username duplicado se rechaza antes de llamar a
Supabase y no se crea ninguna cuenta. Si una carrera permitiera llegar al `signUp`, el
trigger también revertiría el alta y la app mostraría “No pudimos crear la cuenta;
prueba con otro nombre de usuario.”; en ningún caso queda un usuario sin perfil.

**¿Automatizable?** Sí. Playwright para el camino de la pre-consulta; la carrera del
trigger requiere una prueba de integración con base de datos.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-004 — Username inválido por formato o longitud

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional.
- **Prioridad:** P2.
- **Precondiciones:** `/register` cargado; no se necesita una cuenta.
- **Datos de prueba:** `ab`, 21 caracteres, `user name`, `user-name`, `usuário`, `Player_One`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Probar `ab` y un username de 21 caracteres. | Se rechazan con el mensaje de longitud y formato. |
| 2 | Probar `user name`, `user-name`, `user.name` y `usuário`. | Se rechazan; solo se permiten minúsculas, números y `_`. |
| 3 | Probar `Player_One` con un alias desechable y enviar. | Se acepta y se normaliza a `player_one`; el perfil queda en minúsculas. |
| 4 | Revisar que los errores aparezcan en el campo y que el foco vaya al primer campo inválido. | El mensaje está asociado al campo y el foco es visible. |

**Resultado esperado final:** Los formatos inválidos no llegan a Supabase; un username
válido con mayúsculas se normaliza a minúsculas y se guarda así en el perfil.

**¿Automatizable?** Sí. Vitest para `registerSchema` y Playwright para el formulario.
Archivos: `src/features/auth/schemas.test.ts`, `tests/e2e/register.spec.ts`.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-005 — Username reservado

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional / Seguridad.
- **Prioridad:** P2.
- **Precondiciones:** `/register` cargado; lista vigente en `src/features/auth/reserved-usernames.ts`.
- **Datos de prueba:** `admin`, `ADMIN`, `root`, `login`, `Ludora`, ` login `.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Probar `admin`, `ADMIN`, `root`, `login`, `Ludora` y ` login ` con un alias desechable. | Todos se rechazan con “Ese nombre de usuario no está disponible.” |
| 2 | Revisar que la comparación ignore mayúsculas y espacios exteriores. | `ADMIN` y ` login ` también se rechazan. |
| 3 | Revisar que no se haya enviado ninguna petición de registro. | No se crea usuario ni se envía correo. |
| 4 | Probar un username no reservado y válido. | Se acepta; el flujo continúa con normalidad. |

**Resultado esperado final:** Los nombres reservados de la lista vigente no se pueden
usar. Las variantes en español que el criterio de LP-22 pedía pero que todavía no están
en el código (`soporte`, `ayuda`, `registro`, `ajustes`, `perfil`, `diario`, `buscar`,
`estadisticas`, `www`) quedan documentadas como deuda en `docs/auth.md`; este caso no
las marca como reservadas hasta que se implementen.

**¿Automatizable?** Sí. Vitest sobre `isReservedUsername` y Playwright sobre el
formulario.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-006 — Contraseña corta

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional.
- **Prioridad:** P2.
- **Precondiciones:** `/register` cargado.
- **Datos de prueba:** contraseña de 7 caracteres; contraseña válida de 8 caracteres.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Rellenar correo y username válidos y una contraseña de 7 caracteres. | El campo de contraseña no muestra error hasta el envío o el blur. |
| 2 | Pulsar “Crear cuenta”. | Aparece “La contraseña debe tener al menos 8 caracteres.” y el foco va al campo de contraseña. |
| 3 | Revisar la red. | No se envía la petición de registro. |
| 4 | Cambiar a una contraseña válida de 8 caracteres y enviar con un alias desechable. | Se acepta y continúa el flujo. |

**Resultado esperado final:** La contraseña de 7 caracteres se rechaza sin llamar a
Supabase; la de 8 se acepta.

**¿Automatizable?** Sí. Vitest para el esquema y Playwright para el formulario.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-007 — Contraseña igual al correo

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional / Seguridad.
- **Prioridad:** P2.
- **Precondiciones:** `/register` cargado.
- **Datos de prueba:** `ALIAS` y una contraseña igual al correo, con otra combinación de mayúsculas.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Rellenar el correo y usar exactamente la misma cadena como contraseña. | El formulario acepta los caracteres. |
| 2 | Pulsar “Crear cuenta”. | Aparece “La contraseña no puede ser igual a tu correo electrónico.” |
| 3 | Repetir con la contraseña en mayúsculas y el correo en minúsculas. | Se rechaza igual; la comparación no distingue mayúsculas. |
| 4 | Revisar la red. | No se envía la petición de registro. |

**Resultado esperado final:** La contraseña igual al correo se rechaza antes de
Supabase y el mensaje se asocia al campo de contraseña.

**¿Automatizable?** Sí. Vitest y Playwright.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-008 — Contraseña igual al username

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional / Seguridad.
- **Prioridad:** P2.
- **Precondiciones:** `/register` cargado.
- **Datos de prueba:** `USERNAME` y una contraseña igual al username, con otra combinación de mayúsculas.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Rellenar un username y usar la misma cadena como contraseña. | El formulario acepta los caracteres. |
| 2 | Pulsar “Crear cuenta”. | Aparece “La contraseña no puede ser igual a tu nombre de usuario.” |
| 3 | Repetir con la contraseña en mayúsculas y el username en minúsculas. | Se rechaza igual; la comparación no distingue mayúsculas. |
| 4 | Revisar la red. | No se envía la petición de registro. |

**Resultado esperado final:** La contraseña igual al username se rechaza antes de
Supabase y el mensaje se asocia al campo de contraseña.

**¿Automatizable?** Sí. Vitest y Playwright.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-009 — Campos vacíos y foco en el primer error

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional / Accesibilidad.
- **Prioridad:** P2.
- **Precondiciones:** `/register` cargado; no se necesita sesión.
- **Datos de prueba:** formulario completamente vacío; luego un solo campo relleno.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Pulsar “Crear cuenta” sin rellenar nada. | Aparece el bloque `role="alert"` “Revisa los datos del formulario.” con los tres errores. |
| 2 | Revisar los mensajes. | Correo: “Escribe un correo electrónico válido.”; username: el mensaje de 3–20 caracteres; contraseña: “La contraseña debe tener al menos 8 caracteres.” |
| 3 | Revisar el foco. | El foco está en el campo de correo y es visible. |
| 4 | Rellenar solo el correo y volver a enviar. | El correo deja de fallar; siguen los errores de username y contraseña. |
| 5 | Revisar la red. | No se envía ninguna petición de registro con datos inválidos. |

**Resultado esperado final:** El formulario vacío muestra todos los errores, no llama a
Supabase y enfoca el primer campo inválido.

**¿Automatizable?** Sí. Playwright ya cubre el envío vacío en
`tests/e2e/register.spec.ts`; se puede ampliar para los tres mensajes.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-010 — Doble envío del formulario

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional.
- **Prioridad:** P2.
- **Precondiciones:** `/register` cargado; alias desechable; DevTools → Network abierto.
- **Datos de prueba:** `ALIAS`, `USERNAME`, `PASSWORD`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Rellenar datos válidos y pulsar “Crear cuenta” dos veces seguidas, o pulsar Enter dos veces. | El botón se deshabilita y muestra “Creando cuenta…”; el formulario tiene `aria-busy="true"`. |
| 2 | Revisar Network y los logs del servidor. | Se ve una sola petición de registro para ese intento. |
| 3 | Revisar el resultado. | Se llega una sola vez a `/register/check-email`; no aparece un error de correo duplicado ni se crean dos cuentas. |
| 4 | En Supabase, revisar usuarios y perfiles. | Hay un solo usuario y un solo perfil para el alias. |

**Resultado esperado final:** El doble envío no duplica la petición ni la cuenta; el
estado pendiente se refleja en la interfaz y en la red.

**¿Automatizable?** Parcial. Playwright puede intentar dos clics y contar peticiones;
la revisión de la base de datos es manual.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-011 — Enlace expirado o reutilizado

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional / Seguridad.
- **Prioridad:** P2.
- **Precondiciones:** cuenta de prueba con un enlace de confirmación; se conoce la configuración de expiración del proyecto; se puede usar un enlace antiguo o esperar a que expire.
- **Datos de prueba:** enlace caducado y enlace ya usado; alias desechable.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Abrir un enlace de confirmación después de que haya expirado. | Redirige a `/verification-failed` con “No pudimos verificar tu correo”. |
| 2 | Revisar que no se cree sesión. | No hay cookies de sesión nuevas; `/diary` no muestra una sesión iniciada (la protección de rutas llega en la historia 2.2). |
| 3 | Confirmar una cuenta con un enlace válido y volver a abrir el mismo enlace. | Redirige a `/verification-failed`; no se crea una segunda sesión. |
| 4 | Revisar los logs del servidor. | No aparecen el token, el `code` ni el correo en claro. |

**Resultado esperado final:** Un enlace expirado o reutilizado no autentica y muestra
la página de error, sin filtrar tokens ni datos personales.

**¿Automatizable?** Parcial. Se puede automatizar el caso sin parámetros y el enlace
inválido; la expiración real depende de la configuración y del tiempo.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-012 — Enlace abierto en otro navegador

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional / Seguridad.
- **Prioridad:** P2.
- **Precondiciones:** dos navegadores o perfiles distintos (A y B); alias desechable; flujo de confirmación por `code` (PKCE).
- **Datos de prueba:** registro iniciado en A; enlace abierto en B.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Registrarse en el navegador A y esperar el correo. | La cuenta queda pendiente de confirmación. |
| 2 | Abrir el enlace en el navegador B. | Redirige a `/verification-failed` con el texto sobre abrir el enlace en otro navegador o dispositivo. |
| 3 | Revisar la sesión en B. | No se crea sesión en B; `/diary` no muestra una sesión iniciada en ese navegador (la protección de rutas llega en la historia 2.2). |
| 4 | Revisar la sesión en A. | A conserva el flujo iniciado; si el enlace ya se consumió, se puede solicitar uno nuevo desde el registro. |
| 5 | Repetir con la plantilla de `token_hash` cuando esté configurada. | El enlace debe funcionar en otro navegador; si no, se registra la diferencia con la deuda de `docs/email-setup.md`. |

**Resultado esperado final:** Con el flujo PKCE actual, el enlace abierto en otro
navegador no crea sesión y muestra la página de error; la limitación está documentada.
El login todavía no existe (historia 2.2), así que la recuperación se limita a abrir el
enlace en el navegador correcto o solicitar uno nuevo.

**¿Automatizable?** Parcial. Playwright puede simular dos contextos de navegador; la
recepción del correo es manual.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-013 — `next` malicioso no saca del sitio

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Seguridad / E2E.
- **Prioridad:** P1.
- **Precondiciones:** enlace de confirmación válido; se puede editar la URL antes de abrirlo; `BASE_URL` conocido.
- **Datos de prueba:** `next=//evil.example`, `next=https://evil.example`, `next=/%5cevil.example`, `next=/diary?x=1`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Abrir `/auth/confirm?next=//evil.example` sin token ni code. | Redirige a `/verification-failed`; no sale del sitio. |
| 2 | Tomar un enlace válido y añadir `&next=//evil.example` antes de abrirlo. | Tras verificar, la URL final pertenece al mismo origen y cae en `/diary`; no va a `evil.example`. |
| 3 | Repetir con `next=https://evil.example` y `next=/%5cevil.example`. | El resultado es el mismo: fallback interno, nunca un origen externo. |
| 4 | Repetir con `next=/diary?x=1`. | Se conserva la ruta interna y su query string. |
| 5 | Revisar la barra de direcciones y el historial. | No hay redirecciones externas ni esquemas `javascript:`. |

**Resultado esperado final:** `safeNextPath` rechaza destinos externos, protocol-relative
y barras codificadas; el usuario solo puede terminar en una ruta interna.

**¿Automatizable?** Parcial. `src/features/auth/next-path.test.ts` cubre la función;
`tests/e2e/register.spec.ts` cubre el caso sin parámetros. Falta un E2E con un enlace
válido y `next` malicioso.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-014 — Reenvío con enfriamiento y estado sin registro

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional.
- **Prioridad:** P2.
- **Precondiciones:** registro recién completado; `/register/check-email` con la cookie de correo pendiente; sin una cookie `ludora_resend_at` vigente; acceso a la bandeja.
- **Datos de prueba:** `ALIAS`; cookie `ludora_pending_email`; cookie `ludora_resend_at`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Abrir `/register/check-email` después del registro. | Se ve el correo enmascarado y el botón “Reenviar correo” habilitado (el primer reenvío no tiene enfriamiento inicial). |
| 2 | Pulsar “Reenviar correo”. | El botón pasa a “Reenviar correo en 60 s” y queda deshabilitado; el mensaje neutro aparece en `aria-live`. |
| 3 | Recargar la página. | El enfriamiento se conserva leyendo la cookie; el botón sigue deshabilitado con el tiempo restante. |
| 4 | Esperar a que llegue a cero. | El botón se habilita de nuevo y permite otro reenvío. |
| 5 | Borrar la cookie `ludora_pending_email` y recargar. | Aparece “No hay un registro pendiente”, con enlaces para volver al registro o iniciar sesión; no se muestra el formulario de reenvío. |
| 6 | Revisar la bandeja y los logs de Brevo. | El reenvío llega al alias y aparece en los logs; no se revela si la cuenta existe. |

**Resultado esperado final:** El reenvío respeta un enfriamiento de 60 segundos,
persiste al recargar, muestra un mensaje neutro y la página sin registro pendiente
tiene un estado vacío claro.

**¿Automatizable?** Parcial. Playwright puede comprobar el botón, el contador y las
cookies; la recepción del correo es manual.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-015 — Límite de peticiones y mensaje de espera

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional / Seguridad.
- **Prioridad:** P2.
- **Precondiciones:** entorno de staging; alias desechables; ventana de prueba acordada para no afectar a otras personas; se conoce el rate limit configurado en Supabase.
- **Datos de prueba:** varios intentos de registro con alias distintos; opcionalmente, reenvíos.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Repetir registros con alias desechables hasta alcanzar el límite de envío de Supabase (30/h con SMTP propio, salvo ajuste). | En algún intento Supabase responde con límite (`429` / `over_email_send_rate_limit`). |
| 2 | Revisar la UI del registro. | Aparece “Demasiados intentos, espera unos minutos.”; no se muestra el error técnico ni se revela si el correo existe. |
| 3 | Revisar la red y los logs. | No se filtran tokens, correos ni detalles internos; el logger no imprime el error crudo. |
| 4 | Esperar el tiempo indicado y reintentar. | El registro vuelve a funcionar cuando Supabase libera el límite. |
| 5 | Probar el reenvío durante el límite. | El reenvío mantiene el mensaje neutro y no expone el error de límite; el enfriamiento local sigue activo. |

**Resultado esperado final:** El límite se comunica con un mensaje en español, sin
enumeración de correos ni detalles técnicos; el flujo se recupera al esperar.

**¿Automatizable?** Parcial. Se puede simular el error en una prueba unitaria; el
límite real depende de Supabase y debe probarse manualmente en staging.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-016 — Teclado y lector de pantalla

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Accesibilidad.
- **Prioridad:** P1.
- **Precondiciones:** `/register` cargado; no usar el ratón; lector de pantalla o inspector de accesibilidad disponible.
- **Datos de prueba:** teclas Tab, Shift+Tab, Enter, Espacio; lector NVDA, VoiceOver o equivalente.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Recargar `/register` y pulsar Tab desde el inicio. | El foco recorre el logo, los tres campos, el botón de mostrar contraseña, el botón de enviar y el enlace de login en un orden lógico. |
| 2 | Revisar cada campo con el lector. | Cada campo tiene nombre accesible (“Correo electrónico”, “Nombre de usuario”, “Contraseña”), tipo correcto y texto de ayuda asociado. |
| 3 | Activar “Mostrar contraseña” con Espacio o Enter. | El botón tiene `aria-pressed`, cambia su nombre a “Ocultar contraseña” y el texto se muestra. |
| 4 | Enviar el formulario vacío con Enter. | El lector anuncia el `role="alert"` y los mensajes; el foco va al primer campo inválido. |
| 5 | Recorrer los errores con Tab. | Los mensajes están asociados por `aria-describedby` y no se pierde el foco. |
| 6 | Completar un registro y revisar `/register/check-email`. | El título “Revisa tu correo” y el estado del reenvío se anuncian; el botón deshabilitado informa el tiempo restante. |
| 7 | Abrir `/verification-failed` con teclado. | Los enlaces “Iniciar sesión” y “Crear cuenta de nuevo” reciben foco visible y se activan con Enter. |

**Resultado esperado final:** El registro es usable solo con teclado, los campos y
errores tienen nombres y relaciones accesibles, y el lector anuncia los cambios de
estado importantes.

**¿Automatizable?** Parcial. Playwright puede comprobar orden de tabulación, foco,
etiquetas y `aria-*`; la lectura real con lector de pantalla es manual.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-017 — Responsive 360, 768 y 1280 px en claro y oscuro

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Responsive.
- **Prioridad:** P2.
- **Precondiciones:** `/register`, `/register/check-email` y `/verification-failed` accesibles; DevTools responsive.
- **Datos de prueba:** anchos 360, 768 y 1280 px; temas claro y oscuro; un error de formulario visible.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | A 360 px, revisar `/register`. | La tarjeta se centra, los campos ocupan el ancho disponible y no hay scroll horizontal. |
| 2 | A 360 px, provocar los tres errores. | Los mensajes se envuelven sin desbordarse; el botón sigue visible y con altura táctil de al menos 44 px. |
| 3 | A 768 px, revisar la misma pantalla. | La tarjeta mantiene un ancho legible, centrada, sin estirarse en exceso. |
| 4 | A 1280 px, revisar la misma pantalla. | El formulario queda en una columna centrada; no hay elementos cortados ni solapados. |
| 5 | Repetir en `/register/check-email` y `/verification-failed`. | Los estados de reenvío, el correo enmascarado y los botones se leen y se pulsan bien en los tres anchos. |
| 6 | Repetir todo en tema oscuro. | El contraste se mantiene; no hay texto claro sobre fondo claro ni al revés. |
| 7 | Revisar el zoom al 200 %. | El contenido sigue siendo legible y no se solapa. |

**Resultado esperado final:** Las tres pantallas de auth funcionan a 360, 768 y 1280 px,
en claro y oscuro, sin scroll horizontal y con controles táctiles adecuados.

**¿Automatizable?** Parcial. Playwright con viewports y capturas; el contraste y la
percepción visual se revisan a mano.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-018 — Sin PII en logs ni en Sentry

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Seguridad / Observabilidad.
- **Prioridad:** P1.
- **Precondiciones:** staging con Sentry activo y acceso a los logs de Vercel; alias desechable; se puede provocar un error controlado (username duplicado o límite).
- **Datos de prueba:** `ALIAS`, `PASSWORD`, un enlace de confirmación con `token_hash` y otro con `code`; sin copiar valores reales a la evidencia.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Registrar un alias y revisar los logs del servidor de esa petición. | El log no contiene el correo, la contraseña, el `token_hash`, el `code`, cookies ni `Authorization`. |
| 2 | Provocar un error controlado (username duplicado o límite) y revisar el log. | El mensaje es genérico y el contexto no incluye PII; las claves sensibles aparecen como `[REDACTED]` si se registran. |
| 3 | Abrir un enlace de confirmación inválido y revisar el log de `/auth/confirm`. | Solo aparece el mensaje genérico de la etapa `auth-confirm`; no se registran tokens ni el correo. |
| 4 | Revisar el evento correspondiente en Sentry. | `sendDefaultPii` está desactivado; no hay correo, contraseña, cookies, `Authorization`, query string con tokens ni variables de entorno. |
| 5 | Revisar el `beforeSend` y la redacción. | Las claves sensibles se eliminan o se redactan; el evento conserva solo información técnica no personal. |
| 6 | Revisar la cookie de correo pendiente en DevTools. | Es `httpOnly`; no se imprime en consola ni se envía a Sentry. |

**Resultado esperado final:** Ni los logs ni Sentry reciben correo, contraseña, tokens,
códigos o cookies; los errores se diagnostican con identificadores no sensibles.

**¿Automatizable?** Parcial. `src/lib/logger.test.ts` y `src/lib/redaction.ts` cubren la
redacción; la inspección de Sentry y de los logs reales es manual.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-019 — Entrega del correo, remitente y nombre

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Funcional / E2E.
- **Prioridad:** P1.
- **Precondiciones:** SMTP de Brevo configurado y remitente verificado; Confirm email en ON; alias desechable; acceso a la bandeja y a los logs de Brevo.
- **Datos de prueba:** `ALIAS`; remitente `<correo-remitente>`; nombre “Ludora”; enlace esperado a `<staging-url>/auth/confirm`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Registrar el alias desde `/register`. | El alta termina y se muestra `/register/check-email`. |
| 2 | Revisar la bandeja de entrada y spam. | El correo llega en un tiempo razonable; si cae en spam, se anota como observación de entrega. |
| 3 | Revisar el remitente. | El nombre visible es “Ludora” y la dirección es `<correo-remitente>`; no aparece un remitente personal inesperado. |
| 4 | Revisar el asunto y el cuerpo. | El asunto corresponde a la plantilla configurada; el cuerpo está en el idioma previsto y el enlace no está roto. |
| 5 | Abrir el enlace y revisar la URL final. | Aterriza en `<staging-url>/auth/confirm` con `code` o `token_hash` + `type`; no en la raíz ni en `/diary/auth/confirm`. |
| 6 | Revisar Brevo → Transactional → Logs. | El envío aparece como entregado, sin `Email address not authorized` ni rebote. |
| 7 | Revisar la cuota de Brevo. | El consumo es coherente con los correos enviados y no se acerca al límite de 300/día. |

**Resultado esperado final:** El correo se entrega con el remitente y el nombre
correctos, el enlace apunta a `/auth/confirm` y Brevo registra el envío sin errores.

**¿Automatizable?** No. La recepción, el remitente y la bandeja de spam se revisan a
mano; la URL final se puede comprobar con Playwright si se dispone del enlace.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-AUTH-020 — Perfil creado por el trigger y rollback del alta

- **Historia de Jira:** Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22).
- **Tipo:** Datos / Integración.
- **Prioridad:** P1.
- **Precondiciones:** staging con la migración `0001_auth-users-profile-trigger.sql` aplicada; acceso al dashboard de Supabase (Table Editor o SQL Editor); alias desechable.
- **Datos de prueba:** `ALIAS`, `USERNAME`; un alta manual sin `username` para probar el rollback.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Registrar el alias desde `/register` y esperar el alta (no hace falta confirmar el correo para que el trigger se ejecute). | El usuario aparece en `auth.users` y el perfil en `public.profiles`. |
| 2 | Revisar la fila de `profiles`. | `id` coincide con `auth.users.id`; `username` está en minúsculas; `display_name` coincide con el username; `timezone = UTC`, `locale = es`, `is_public = false`. |
| 3 | Intentar registrar un username duplicado o inválido con un alias nuevo. | El alta falla y no queda un usuario de Auth sin perfil; el error se muestra como username no disponible. |
| 4 | En el dashboard, intentar crear un usuario **sin** `username` en User Metadata. | El alta falla y no queda usuario ni perfil; el trigger revierte la transacción. |
| 5 | Repetir con un `username` que viole el `CHECK` o el `UNIQUE`. | El alta falla y no deja datos parciales. |
| 6 | Borrar el usuario de prueba desde `Authentication → Users`. | El perfil se elimina en cascada; no quedan filas huérfanas. |

**Resultado esperado final:** El trigger crea exactamente un perfil por usuario con los
valores normalizados y, si el username falta o no cumple las restricciones, el alta
completa se revierte sin usuarios huérfanos.

**¿Automatizable?** Parcial. Se puede automatizar con una prueba de integración que
inserte en `auth.users` y consulte `public.profiles`; el dashboard y el borrado en
cascada se verifican a mano.

**Estado:** Pendiente.

**Evidencia:** —
