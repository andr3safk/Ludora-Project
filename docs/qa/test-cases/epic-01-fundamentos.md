# Casos de prueba — Épica 1: Fundamentos

**Resumen de ejecución:** 14 casos en total; 2 Pasado, 12 Pendiente, 0 Fallido,
0 Bloqueado. Fecha de ejecución: 2026-12-07.

**Historias cubiertas:** Épica 1 · Historias 1.3 (CI/CD y entornos, LP-18), 1.5
(sistema de diseño, LP-20) y 1.6 (errores y logging, LP-21). La historia 1.4
(modelo de datos y Supabase) todavía no tiene casos manuales en esta entrega; se
cubrirá cuando existan migraciones y políticas RLS que probar.

**Entorno de referencia:** staging (`develop` en Vercel Preview) salvo que el caso
indique local o producción. En todos los casos se anota el `commit` que devuelve
`GET /api/health`.

**Datos de prueba:**

- `BASE_URL`: `http://localhost:3000` o la URL de Preview de staging.
- `COMMIT`: campo `commit` de `GET /api/health`.
- Anchos: 360, 768 y 1280 px.
- Temas: claro, oscuro y sistema.
- Navegadores: Chrome y Firefox de escritorio; Safari en iPhone; Chrome en Android.

## Sesión de ejecución

- **Fecha:** 2026-12-07 (hora de Colombia; los timestamps de la API están en UTC y por
  eso muestran 2026-12-08).
- **Entorno:** staging.
- **URL base:** `https://ludora-project-6dq2em916-andr3safks-projects.vercel.app`
- **Commit:** `7e0a4ee`.
- **Navegador/herramienta:** Zen Browser en Arch Linux; las pruebas de API se hicieron
  con `curl` desde la terminal.

## Resumen

| ID | Título | Historia | Tipo | Prioridad | Estado |
| --- | --- | --- | --- | --- | --- |
| TC-API-001 | `GET /api/health` responde 200 con la estructura esperada | 1.3 | API | P1 | Pasado (2026-12-07) |
| TC-API-002 | `/api/health` no expone secretos ni datos internos | 1.3 | API / Seguridad | P1 | Pasado (2026-12-07) |
| TC-ERR-001 | Página 404 para rutas inexistentes | 1.6 | Funcional | P2 | Pendiente |
| TC-ERR-002 | Error boundary raíz muestra el error sin detalles técnicos | 1.6 | Funcional | P2 | Pendiente |
| TC-ERR-003 | Error boundary de `(app)` conserva la navegación | 1.6 | Funcional / Responsive | P2 | Pendiente |
| TC-ERR-004 | `global-error` cubre un fallo del layout raíz | 1.6 | Funcional | P2 | Pendiente |
| TC-THEME-001 | Tema claro, oscuro y sistema sin parpadeo | 1.5 | Funcional / Visual | P2 | Pendiente |
| TC-THEME-002 | El selector de tema cambia, persiste y es accesible | 1.5 | Funcional / A11y | P2 | Pendiente |
| TC-NAV-001 | Navegación responsive: barra inferior y lateral | 1.5 | Responsive | P1 | Pendiente |
| TC-NAV-002 | Rutas principales y estado activo | 1.5 | Funcional | P2 | Pendiente |
| TC-A11Y-001 | Navegación por teclado, skip link y foco visible | 1.5 | Accesibilidad | P1 | Pendiente |
| TC-DESIGN-001 | `/design` responde 404 en producción | 1.5 | Seguridad / Funcional | P1 | Pendiente |
| TC-CI-001 | El CI falla ante un error de lint | 1.3 | CI | P1 | Pendiente |
| TC-CI-002 | El CI falla ante un error de tipos | 1.3 | CI | P1 | Pendiente |

---

## TC-API-001 — `GET /api/health` responde 200 con la estructura esperada

- **Historia de Jira:** Épica 1 · Historia 1.3 — CI/CD y entornos (LP-18).
- **Tipo:** API / smoke.
- **Prioridad:** P1.
- **Precondiciones:** La app está levantada en local o staging; no se necesita sesión.
- **Datos de prueba:** `BASE_URL`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Ejecutar `mkdir -p /tmp/qa && curl -sS -D /tmp/qa/health.headers -o /tmp/qa/health.json "$BASE_URL/api/health"`. | El comando termina sin error. |
| 2 | Revisar la primera línea de `/tmp/qa/health.headers`. | Incluye `200`. |
| 3 | Revisar `content-type` en `/tmp/qa/health.headers`. | Incluye `application/json`. |
| 4 | Ejecutar `cat /tmp/qa/health.json`. | Devuelve un objeto JSON con exactamente las claves `status`, `environment`, `commit` y `timestamp`. |
| 5 | Comprobar los valores. | `status` es `"ok"`; `environment` es `"local"`, `"preview"` o `"production"`; `commit` es `null` o 7 caracteres hexadecimales; `timestamp` es una fecha ISO 8601 reciente. |
| 6 | Repetir la petición dos veces con 2 segundos de diferencia. | El `timestamp` cambia; la respuesta no se sirve desde caché. |

**Resultado esperado final:** `200` con JSON válido, cuatro claves y valores coherentes
con el entorno. No hay claves adicionales.

**¿Automatizable?** Sí. Test de route handler con Vitest o petición de Playwright.

**Estado:** Pasado (2026-12-07).

**Evidencia:** Ejecutado el 2026-12-07 con `curl` desde Zen Browser en Arch Linux,
commit `7e0a4ee`. Archivos:
[`TC-API-001-health.json`](../evidence/TC-API-001-health.json) y
[`TC-API-001-health-headers.txt`](../evidence/TC-API-001-health-headers.txt).

---

## TC-API-002 — `/api/health` no expone secretos ni datos internos

- **Historia de Jira:** Épica 1 · Historia 1.3 — CI/CD y entornos (LP-18).
- **Tipo:** API / Seguridad.
- **Prioridad:** P1.
- **Precondiciones:** TC-API-001 ejecutado; acceso a la respuesta de `/api/health`.
- **Datos de prueba:** `BASE_URL` y `.env.local` del entorno local (solo para comparar,
  sin copiar valores a la evidencia).

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Ejecutar `mkdir -p /tmp/qa` y guardar la respuesta en `/tmp/qa/health.json`. | Archivo disponible. |
| 2 | Buscar nombres de variables sensibles: `DATABASE_URL`, `RAWG_API_KEY`, `SENTRY_AUTH_TOKEN`, `SUPABASE_SERVICE_ROLE`, `SUPABASE_SECRET`, `POSTGRES_URL`. | No aparece ninguno. |
| 3 | Buscar patrones de conexión y tokens: `postgres://`, `postgresql://`, `sb_secret_`, `sb_publishable_`, `sentry.io`, `Bearer `. | No aparece ninguno. |
| 4 | Comparar el cuerpo con los valores de `.env.local` que sean secretos. | Ningún valor secreto aparece en el cuerpo ni en las cabeceras. |
| 5 | Revisar que la respuesta no incluya stack traces, rutas del servidor ni mensajes internos. | Solo aparecen las cuatro claves del contrato. |
| 6 | Revisar las cabeceras de respuesta. | No hay `set-cookie` ni cabeceras con credenciales. |

**Resultado esperado final:** La respuesta solo contiene `status`, `environment`,
`commit` y `timestamp`; no revela configuración, credenciales ni detalles internos.

**¿Automatizable?** Sí. Test que compare las claves exactas y busque patrones prohibidos
en cuerpo y cabeceras.

**Estado:** Pasado (2026-12-07).

**Evidencia:** Ejecutado el 2026-12-07 con `curl` desde Zen Browser en Arch Linux,
commit `7e0a4ee`. Archivos:
[`TC-API-001-health.json`](../evidence/TC-API-001-health.json) y
[`TC-API-001-health-headers.txt`](../evidence/TC-API-001-health-headers.txt). No se
adjuntaron valores reales de secretos.

**Limitación:** el `SENTRY_AUTH_TOKEN` comparado es el local; si el de Vercel es
distinto, esa comparación concreta no lo cubre (la búsqueda por patrones sí aplica).

---

## TC-ERR-001 — Página 404 para rutas inexistentes

- **Historia de Jira:** Épica 1 · Historia 1.6 — Errores y logging (LP-21).
- **Tipo:** Funcional / smoke.
- **Prioridad:** P2.
- **Precondiciones:** App accesible en local o staging.
- **Datos de prueba:** Ruta `/ruta-qa-inexistente-<fecha>`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Abrir `$BASE_URL/ruta-qa-inexistente-2026` en una pestaña nueva. | Se muestra la página 404 de Ludora. |
| 2 | Revisar el código HTTP en DevTools → Network → documento. | Es `404`. |
| 3 | Revisar el título de la pestaña. | Es `Página no encontrada · Ludora`. |
| 4 | Revisar el contenido. | Hay un `h1` accesible “Página no encontrada”, un `h2` visible con el mismo texto y la descripción “La página que buscas no existe o se movió…”. |
| 5 | Revisar que no aparezcan detalles técnicos. | No hay stack trace, ruta del servidor ni mensaje de Next.js. |
| 6 | Hacer clic en “Volver al diario”. | Navega a `/diary` y carga el diario. |
| 7 | Repetir a 360 px y 1280 px, en claro y oscuro. | La página se centra, no se desborda y mantiene contraste legible. |

**Resultado esperado final:** 404 correcta, en español, sin detalles internos y con un
camino claro de vuelta al diario.

**¿Automatizable?** Sí. Playwright: `request.get` para el 404 y navegación del enlace.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-ERR-002 — Error boundary raíz muestra el error sin detalles técnicos

- **Historia de Jira:** Épica 1 · Historia 1.6 — Errores y logging (LP-21).
- **Tipo:** Funcional.
- **Prioridad:** P2.
- **Precondiciones:** Repo local; se puede crear un fixture temporal y eliminarlo
  después. No se commitea.
- **Datos de prueba:** Fixture temporal `src/app/qa-error-root/page.tsx`.

**Preparación del fixture**

```tsx
// src/app/qa-error-root/page.tsx — temporal, eliminar al terminar
export const dynamic = "force-dynamic";

export default function QaErrorRootPage() {
  throw new Error("QA: error de prueba del boundary raíz")
}
```

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Crear el fixture y ejecutar `pnpm dev` (o `pnpm build && pnpm start` para ver la página sin overlay). | El servidor arranca. |
| 2 | Abrir `http://localhost:3000/qa-error-root`. | Se muestra la página de error de Ludora, no la página del fixture. |
| 3 | Revisar el título de la pestaña. | Es `Ludora` (el layout raíz sigue aplicando); no contiene el mensaje técnico. |
| 4 | Revisar el contenido. | Aparecen “Algo salió mal”, la descripción en español, “Reintentar” y “Volver al diario”. |
| 5 | Buscar el texto `QA: error de prueba` y cualquier stack trace. | No aparece el mensaje técnico. |
| 6 | Revisar si aparece “Código de referencia”. | Si Next generó `digest`, aparece con un valor corto; si no, el bloque no se muestra. Nunca se muestra `error.message`. |
| 7 | Hacer clic en “Reintentar”. | Se vuelve a intentar renderizar la ruta; el fixture vuelve a fallar y la página de error sigue visible. No hay pantalla en blanco. |
| 8 | Hacer clic en “Volver al diario”. | Navega a `/diary` y la app funciona con normalidad. |
| 9 | Repetir a 360 px y 1280 px, en claro y oscuro. | La tarjeta se centra, no se desborda y mantiene contraste. |
| 10 | Eliminar el fixture y ejecutar `pnpm check`. | El árbol queda limpio y las comprobaciones pasan. |

**Resultado esperado final:** El boundary raíz captura el error, muestra un mensaje
genérico en español, no filtra el mensaje técnico y permite reintentar o volver.

**¿Automatizable?** No mientras el fixture sea manual. Se puede automatizar con una
ruta de prueba solo en desarrollo, pero no se añade en esta entrega.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-ERR-003 — Error boundary de `(app)` conserva la navegación

- **Historia de Jira:** Épica 1 · Historia 1.6 — Errores y logging (LP-21).
- **Tipo:** Funcional / Responsive.
- **Prioridad:** P2.
- **Precondiciones:** Repo local; fixture temporal dentro de `(app)`.
- **Datos de prueba:** Fixture temporal `src/app/(app)/qa-error-app/page.tsx`.

**Preparación del fixture**

```tsx
// src/app/(app)/qa-error-app/page.tsx — temporal, eliminar al terminar
export const dynamic = "force-dynamic";

export default function QaErrorAppPage() {
  throw new Error("QA: error de prueba del boundary de la app")
}
```

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Crear el fixture y arrancar la app. | El servidor arranca. |
| 2 | Abrir `http://localhost:3000/qa-error-app`. | Se muestra el error dentro del layout de la app. |
| 3 | Revisar el contenido. | “Algo salió mal”, “Reintentar” y “Volver al diario”; no aparece el mensaje técnico. |
| 4 | A 1280 px, revisar la barra lateral. | La barra lateral sigue visible y se puede usar. |
| 5 | A 360 px, revisar la barra inferior y el header móvil. | Siguen visibles; el contenido no queda tapado por la barra inferior. |
| 6 | Navegar a `/search` desde la barra lateral o inferior. | La navegación funciona y sale de la pantalla de error. |
| 7 | Repetir en claro y oscuro. | El error mantiene contraste y no rompe el layout. |
| 8 | Eliminar el fixture y ejecutar `pnpm check`. | El árbol queda limpio y las comprobaciones pasan. |

**Resultado esperado final:** El error de una ruta de `(app)` se muestra dentro del
shell, sin perder la navegación, y el mensaje técnico no se filtra.

**¿Automatizable?** No mientras el fixture sea manual.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-ERR-004 — `global-error` cubre un fallo del layout raíz

- **Historia de Jira:** Épica 1 · Historia 1.6 — Errores y logging (LP-21).
- **Tipo:** Funcional.
- **Prioridad:** P2.
- **Precondiciones:** Repo local; se modifica temporalmente `src/app/layout.tsx` y se
  restaura después. No se commitea.
- **Datos de prueba:** `throw new Error("QA: error de prueba del layout raíz")` al inicio
  de `RootLayout`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Añadir el `throw` al inicio de `RootLayout` y ejecutar `pnpm build && pnpm start` (evita el overlay de desarrollo). | El build termina y el servidor arranca. |
| 2 | Abrir `http://localhost:3000/diary`. | Se muestra la página de `global-error`, no una pantalla en blanco. |
| 3 | Revisar el HTML generado. | El documento tiene `lang="es"` y el título `Error · Ludora`. |
| 4 | Revisar el contenido. | “Algo salió mal”, “Reintentar” y “Volver al diario”; no aparece el mensaje técnico ni un stack trace. |
| 5 | Revisar el tema con `localStorage.theme = "dark"` y recargar. | La página de error respeta el tema oscuro; con `light` o sin valor, respeta el claro o el sistema. |
| 6 | Revisar “Código de referencia”. | Si existe `digest`, se muestra; si no, no aparece. Nunca se muestra `error.message`. |
| 7 | Hacer clic en “Reintentar”. | Se reintenta el render; como el layout sigue fallando, la página de error permanece. |
| 8 | Restaurar `src/app/layout.tsx` y ejecutar `pnpm check`. | El árbol queda limpio y las comprobaciones pasan. |

**Resultado esperado final:** Un fallo del layout raíz muestra la página de emergencia
en español, con tema y sin detalles técnicos.

**¿Automatizable?** No mientras el fallo sea manual.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-THEME-001 — Tema claro, oscuro y sistema sin parpadeo

- **Historia de Jira:** Épica 1 · Historia 1.5 — Sistema de diseño (LP-20).
- **Tipo:** Funcional / Visual.
- **Prioridad:** P2.
- **Precondiciones:** Navegador con DevTools; `localStorage` limpio; app local o staging.
- **Datos de prueba:** `/diary`; temas `light`, `dark`, `system`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Abrir DevTools → Application → Local Storage y borrar la clave `theme`. | No hay tema guardado. |
| 2 | En DevTools → Rendering, emular `prefers-color-scheme: light`; recargar con caché deshabilitada. | El `html` no tiene la clase `dark`; el fondo es claro y el texto legible. |
| 3 | Emular `prefers-color-scheme: dark`; recargar. | El `html` tiene la clase `dark`; el fondo es oscuro y el texto legible. |
| 4 | Cambiar el tema a “Sistema” con el selector; alternar la emulación del sistema y recargar. | La app sigue el tema del sistema en cada recarga. |
| 5 | Grabar la pantalla o usar DevTools → Performance con red lenta y recargar en oscuro. | El primer pintado ya es oscuro; no hay destello blanco apreciable. |
| 6 | Repetir en `/`, `/search`, `/stats`, `/profile` y una ruta 404. | Todas respetan el tema y no parpadean. |
| 7 | Revisar contraste de texto y controles en ambos temas. | El texto es legible; no hay texto claro sobre fondo claro ni al revés. |

**Resultado esperado final:** Claro, oscuro y sistema funcionan, persisten y no producen
un destello de tema incorrecto al cargar.

**¿Automatizable?** Parcial. Playwright puede comprobar `html.dark` y capturas; la
ausencia de parpadeo se valida con grabación o inspección visual.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-THEME-002 — El selector de tema cambia, persiste y es accesible

- **Historia de Jira:** Épica 1 · Historia 1.5 — Sistema de diseño (LP-20).
- **Tipo:** Funcional / Accesibilidad.
- **Prioridad:** P2.
- **Precondiciones:** `/diary` cargado; `localStorage` limpio.
- **Datos de prueba:** Botón de tema en el header móvil o en la barra lateral.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | A 360 px, localizar el botón de tema en el header. | El botón tiene un nombre accesible que empieza por “Tema actual: …”. |
| 2 | Hacer clic una vez. | Pasa de “Sistema” a “Claro”; el `html` pierde `dark` si el sistema era oscuro; `localStorage.theme` es `light`. |
| 3 | Hacer clic de nuevo. | Pasa a “Oscuro”; `html.dark` está presente; `localStorage.theme` es `dark`. |
| 4 | Hacer clic de nuevo. | Vuelve a “Sistema”; `localStorage.theme` es `system`. |
| 5 | Recargar después de elegir “Oscuro”. | La app sigue en oscuro y el botón anuncia “Tema actual: Oscuro”. |
| 6 | A 1280 px, repetir con el botón de la barra lateral. | El ciclo y la persistencia son iguales; el botón muestra la etiqueta “Sistema/Claro/Oscuro”. |
| 7 | Usar Tab y Enter para cambiar el tema. | El botón recibe foco visible y se activa con teclado. |

**Resultado esperado final:** El selector cicla Sistema → Claro → Oscuro → Sistema,
persiste en `localStorage` y tiene nombre accesible y foco visible.

**¿Automatizable?** Sí. Playwright puede hacer clic, leer `localStorage` y la clase
`dark`; el nombre accesible se comprueba con el rol de botón.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-NAV-001 — Navegación responsive: barra inferior y lateral

- **Historia de Jira:** Épica 1 · Historia 1.5 — Sistema de diseño (LP-20).
- **Tipo:** Responsive.
- **Prioridad:** P1.
- **Precondiciones:** `/diary` cargado; DevTools responsive.
- **Datos de prueba:** Anchos 360, 768 y 1280 px; temas claro y oscuro.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | A 360 px, revisar el header móvil. | Se ve el logo “Ludora” y el botón de tema; el header es sticky. |
| 2 | A 360 px, revisar la barra inferior. | Se ven exactamente cuatro destinos: Diario, Buscar, Estadísticas y Perfil. |
| 3 | Medir la altura de cada enlace de la barra inferior. | Es de al menos 44 px (el diseño usa `min-h-14`, 56 px). |
| 4 | Revisar el padding inferior de la barra. | Incluye `env(safe-area-inset-bottom)`; en un dispositivo con notch no tapa los controles. |
| 5 | A 360 px, desplazar el contenido hasta el final. | El último contenido no queda oculto detrás de la barra inferior. |
| 6 | A 768 px, revisar la navegación. | Aparece la barra lateral; el header móvil y la barra inferior están ocultos. |
| 7 | A 1280 px, revisar la navegación. | La barra lateral sigue visible y el contenido tiene el margen izquierdo correcto. |
| 8 | En cada ancho, revisar que no haya scroll horizontal. | El documento no se desborda. |
| 9 | Repetir en claro y oscuro. | La navegación mantiene contraste y bordes visibles. |

**Resultado esperado final:** La barra inferior domina en móvil, la lateral desde `md`,
sin solapamientos, sin scroll horizontal y con objetivos táctiles de al menos 44 px.

**¿Automatizable?** Sí. Playwright con viewports 360, 768 y 1280 y comprobación de
visibilidad y tamaños.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-NAV-002 — Rutas principales y estado activo

- **Historia de Jira:** Épica 1 · Historia 1.5 — Sistema de diseño (LP-20).
- **Tipo:** Funcional / smoke.
- **Prioridad:** P2.
- **Precondiciones:** App cargada en `/diary`.
- **Datos de prueba:** Rutas `/diary`, `/search`, `/stats`, `/profile`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Abrir `$BASE_URL/`. | Redirige a `/diary`. |
| 2 | Hacer clic en “Buscar”. | Navega a `/search`; el título de la página es “Buscar · Ludora”. |
| 3 | Hacer clic en “Estadísticas”. | Navega a `/stats`; el título es “Estadísticas · Ludora”. |
| 4 | Hacer clic en “Perfil”. | Navega a `/profile`; el título es “Perfil · Ludora”. |
| 5 | Hacer clic en “Diario”. | Vuelve a `/diary`; el título es “Diario · Ludora”. |
| 6 | En cada ruta, revisar el enlace activo. | El enlace correspondiente tiene `aria-current="page"` y estilo activo. |
| 7 | En cada ruta, revisar el `h1`. | Coincide con el nombre de la sección y no hay más de un `h1`. |
| 8 | Abrir una subruta inexistente como `/diary/qa`. | Se muestra la 404, no una página en blanco. |

**Resultado esperado final:** Las cuatro rutas principales navegan, muestran su título
y marcan el destino activo; `/` redirige al diario.

**¿Automatizable?** Sí. Playwright con navegación y `aria-current`.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-A11Y-001 — Navegación por teclado, skip link y foco visible

- **Historia de Jira:** Épica 1 · Historia 1.5 — Sistema de diseño (LP-20).
- **Tipo:** Accesibilidad.
- **Prioridad:** P1.
- **Precondiciones:** `/diary` cargado; no usar el ratón durante la prueba.
- **Datos de prueba:** Teclas Tab, Shift+Tab, Enter y Espacio.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Recargar `/diary` y pulsar Tab una vez. | Aparece el enlace “Saltar al contenido” en la esquina superior izquierda, visible y con foco. |
| 2 | Pulsar Enter. | El foco pasa al `main` con `id="contenido"`; se puede seguir tabulando desde ahí. |
| 3 | Seguir tabulando por el header, la navegación y el contenido. | Cada elemento interactivo recibe foco visible con un anillo de al menos 3 px. |
| 4 | Tabulando, llegar a los enlaces de navegación. | El orden es lógico: logo, tema, destinos, contenido. |
| 5 | Activar “Buscar” con Enter. | Navega a `/search`; el foco no se pierde en un lugar invisible. |
| 6 | A 360 px, repetir con la barra inferior. | Los cuatro destinos reciben foco visible y se activan con Enter. |
| 7 | Usar Shift+Tab desde el primer elemento. | No hay trampa de foco; se puede retroceder. |
| 8 | Revisar el botón de tema con lector de pantalla o inspector de accesibilidad. | Tiene nombre accesible y estado deshabilitado solo mientras no está montado. |

**Resultado esperado final:** Toda la navegación principal es usable con teclado, el
skip link funciona y el foco siempre es visible.

**¿Automatizable?** Parcial. Playwright puede recorrer con Tab y comprobar foco; la
percepción visual del anillo y la lectura con lector de pantalla requieren revisión
manual.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-DESIGN-001 — `/design` responde 404 en producción

- **Historia de Jira:** Épica 1 · Historia 1.5 — Sistema de diseño (LP-20).
- **Tipo:** Seguridad / Funcional.
- **Prioridad:** P1.
- **Precondiciones:** Acceso a staging y a producción, o capacidad de simular
  `VERCEL_ENV=production` en local.
- **Datos de prueba:** `/design`, `/sentry-example-page`, `/api/sentry-example-api`.

**Nota de alcance:** los pasos 3, 5 y 6 requieren que `main` tenga desplegadas
`/design`, `/sentry-example-page` y `/api/sentry-example-api`. Hasta entonces, el caso
no se puede completar y no debe marcarse como `Pasado`: un 404 de una ruta inexistente
no valida el guard.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | En local sin `VERCEL_ENV=production`, abrir `$BASE_URL/design`. | Responde `200` y muestra “Sistema de diseño”. |
| 2 | En staging, abrir `https://<preview>/design`. | Responde `200` y muestra el catálogo. |
| 3 | En producción, abrir `https://<dominio>/design`. | Responde `404` y muestra la página 404 de Ludora, no el catálogo. |
| 4 | En local, si se quiere simular sin desplegar: `VERCEL_ENV=production pnpm build && VERCEL_ENV=production pnpm start`, y abrir `/design`. No usar `next dev` para esta comprobación. | También responde `404`; sirve para validar el guard con un build de producción. |
| 5 | En producción, abrir `/sentry-example-page`. | Responde `404`. |
| 6 | En producción, llamar a `/api/sentry-example-api`. | Responde `404`; no ejecuta el error de ejemplo. |
| 7 | Revisar que la 404 de producción no revele que la ruta existe. | El mensaje es el genérico de “Página no encontrada”. |

**Resultado esperado final:** Las rutas internas de desarrollo no son accesibles en
producción; fuera de producción siguen disponibles para el equipo.

**¿Automatizable?** Sí. Playwright contra producción y staging, o test de route handler
con `VERCEL_ENV` simulado.

**Estado:** Pendiente.

**Evidencia:** —

---

## TC-CI-001 — El CI falla ante un error de lint

- **Historia de Jira:** Épica 1 · Historia 1.3 — CI/CD y entornos (LP-18).
- **Tipo:** CI.
- **Prioridad:** P1.
- **Precondiciones:** Repo con permisos para crear una rama temporal y abrir un PR en
  borrador; GitHub Actions activo.
- **Datos de prueba:** Rama `qa/ci-lint-failure`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Crear una rama temporal desde la rama actual: `git switch -c qa/ci-lint-failure`. | Rama creada. |
| 2 | Añadir `debugger;` al inicio de `src/app/page.tsx`. | El archivo cambia solo para la prueba. |
| 3 | Ejecutar `pnpm lint` antes de hacer commit. | Si `debugger;` no está activo, el comando puede salir con `0`; en ese caso aplicar el plan B de abajo. |
| 4 | Con un error de lint confirmado, hacer commit y push de la rama temporal; abrir un PR **en borrador** contra `develop`. El CI no se dispara con un push suelto a una rama que no sea `main` o `develop`. | GitHub Actions inicia el job `check` en el PR. |
| 5 | Esperar el resultado en Actions. | El job falla en el paso `pnpm lint`; los pasos siguientes no se ejecutan. |
| 6 | Cerrar el PR y borrar la rama temporal. | No queda ninguna rama ni PR de prueba. |
| 7 | Verificar que `develop` sigue con CI en verde. | El fallo fue solo de la rama temporal. |

**Plan B si `debugger;` no falla:** retirar `debugger;` y crear
`src/app/qa-lint-error/page.tsx` con una llamada condicional a `useState`;
`react-hooks/rules-of-hooks` está configurado como error en `eslint-config-next`:

```tsx
"use client"

import { useState } from "react"

export default function QaLintErrorPage() {
  if (process.env.NODE_ENV === "development") {
    useState(0)
  }

  return null
}
```

**Resultado esperado final:** Un error de lint hace que el CI falle y bloquee la fusión.

**¿Automatizable?** Sí, es una prueba del propio CI. No se automatiza en cada PR; se
ejecuta al validar el workflow o cuando se cambie la configuración.

**Estado:** Pendiente.

**Evidencia:** — (enlace al run fallido y al run verde posterior).

---

## TC-CI-002 — El CI falla ante un error de tipos

- **Historia de Jira:** Épica 1 · Historia 1.3 — CI/CD y entornos (LP-18).
- **Tipo:** CI.
- **Prioridad:** P1.
- **Precondiciones:** Igual que TC-CI-001.
- **Datos de prueba:** Rama `qa/ci-type-failure`.

**Pasos**

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | Crear una rama temporal: `git switch -c qa/ci-type-failure`. | Rama creada. |
| 2 | Añadir en un archivo `.ts` una asignación inválida, por ejemplo `const qa: number = "texto"`. | El archivo cambia solo para la prueba. |
| 3 | Ejecutar `pnpm typecheck`. | Falla con un error de TypeScript. |
| 4 | Hacer commit y push de la rama temporal; abrir un PR **en borrador** contra `develop`. El CI no se dispara con un push suelto a una rama que no sea `main` o `develop`. | GitHub Actions inicia el job `check` en el PR. |
| 5 | Esperar el resultado en Actions. | El job falla en el paso `pnpm typecheck`; no llega al build. |
| 6 | Cerrar el PR y borrar la rama temporal. | No queda ninguna rama ni PR de prueba. |
| 7 | Verificar que `develop` sigue con CI en verde. | El fallo fue solo de la rama temporal. |

**Resultado esperado final:** Un error de tipos hace que el CI falle y bloquee la fusión.

**¿Automatizable?** Sí, es una prueba del propio CI. Se ejecuta al validar el workflow.

**Estado:** Pendiente.

**Evidencia:** — (enlace al run fallido y al run verde posterior).
