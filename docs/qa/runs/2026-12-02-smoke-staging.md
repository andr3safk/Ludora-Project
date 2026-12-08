# Informe de smoke test — staging — 2026-12-02

**Resultado:** Pasado con observaciones no bloqueantes.
**Ejecutor:** Andrés Carrillo.
**Entorno:** Vercel Preview (staging).
**URL:** `https://ludora-project-6dq2em916-andr3safks-projects.vercel.app/diary`
**Commit desplegado:** `7e0a4ee`
**Health:** `status: "ok"`, `environment: "preview"`, `timestamp: "2026-12-03T04:45:42.407Z"`.
**Fecha local reportada:** 2026-12-02, 23:30.
**Navegador:** Zen Browser (base Firefox) en Arch Linux.
**Anchos probados:** 360, 768 y 1280 px (los de la checklist; el ejecutor indicó
“todos los tamaños”).
**Temas probados:** claro y oscuro.

> El smoke test confirma que el despliegue de staging está sano. No sustituye la
> ejecución de los 14 casos de la Épica 1, que siguen en `Pendiente`.

## 1. Resultados por sección

| Sección | Resultado | Notas |
| --- | --- | --- |
| 1. Despliegue y salud | Pasado | `/api/health` devuelve `200`, `status: "ok"`, entorno `preview` y commit `7e0a4ee`. |
| 2. Navegación principal | Pasado | Checklist en verde: `/`, `/diary`, `/search`, `/stats`, `/profile`, 404 y enlace de vuelta. |
| 3. Tema y responsive | Pasado | Probados 360, 768 y 1280 px; temas claro y oscuro. |
| 4. Accesibilidad básica | Pasado | Checklist en verde: skip link, foco, teclado y sin trampa de foco. |
| 5. Rutas internas y Sentry | Pasado | `/design` y `/sentry-example-page` disponibles en staging; eventos de prueba recibidos. |
| 6. Cierre | Pasado | Sin errores nuevos reportados en consola para las rutas revisadas. |

## 2. Evidencia

La carpeta de capturas creada por el ejecutor está en
[`docs/Capturas QA`](../../Capturas%20QA/).

| Evidencia | Qué muestra |
| --- | --- |
| [Error de prueba enviado](../../Capturas%20QA/Error_de_prueba_enviado.png) | La página de ejemplo confirma que el error de servidor se envió a Sentry. |
| [Errores en Sentry](../../Capturas%20QA/Errores_sentry.png) | Lista de eventos de prueba: backend y frontend. |
| [Error de backend](../../Capturas%20QA/Error_prueba_backend.png) | Evento de servidor con `environment: preview`, release `7e0a4ee801c3` y stack trace al archivo fuente. |
| [Error de frontend](../../Capturas%20QA/Error_prueba_frontend.png) | Evento de cliente con `environment: preview`, URL de staging y stack trace al archivo fuente. |
| [uBlock activo](../../Capturas%20QA/Addblock_activo.png) | Con uBlock Origin activo, la página muestra “No se pudo conectar con Sentry”. |
| [uBlock inactivo](../../Capturas%20QA/Addblock_innactivo.png) | Con uBlock Origin desactivado, la página vuelve a funcionar con normalidad. |

**Salud del despliegue:** evidencia textual aportada por el ejecutor; no se adjuntó captura
de `/api/health`.

**Checklist completa:** el ejecutor confirmó que todas las casillas quedaron en verde,
pero no se adjuntó captura de la checklist. Se registra como evidencia declarada, no como
captura.

## 3. Observaciones

### 3.1. uBlock Origin bloquea la prueba de Sentry

Con uBlock Origin activo, la página de ejemplo no puede conectar con Sentry y muestra:

> No se pudo conectar con Sentry. Revisa tu conexión o un bloqueador de anuncios.

La captura de uBlock muestra `3 o 3 %` de bloqueo en esa página. Al desactivarlo, la
página funciona y el error de prueba llega a Sentry.

**Conclusión:** no es un bug de Ludora. Es una limitación del entorno de prueba. Para
validar Sentry hay que desactivar el bloqueador. Queda añadido como nota en
[`smoke-test.md`](../smoke-test.md).

### 3.2. Cobertura de navegadores

Zen Browser está basado en Firefox, así que cubre la familia Firefox, pero no sustituye
una ejecución en Chrome de escritorio, Safari en iPhone ni Chrome en Android. Para el
release completo sigue siendo necesario cubrir la matriz de
[`test-plan.md`](../test-plan.md).

### 3.3. Eventos de Sentry

Las capturas muestran tres eventos de prueba: dos recientes (backend y frontend) y uno
anterior de hace unos 23 minutos. Los eventos recientes incluyen `environment: preview`,
release `7e0a4ee801c3` y stack traces que apuntan a archivos fuente, por lo que los source
maps funcionaron en esta prueba.

Conviene confirmar que staging y producción usan el proyecto/DSN de Sentry previsto, ya
que en la lista aparecen eventos asociados a más de un proyecto. No bloquea el smoke,
pero es una comprobación de configuración pendiente.

### 3.4. Evidencia de la checklist

No hay captura de la checklist completa. Para marcar los casos formales de la Épica 1
como `Pasado` hace falta ejecutar cada caso y adjuntar su evidencia. Este informe solo
acredita el smoke test.

## 4. Conclusión

- **Smoke test de staging:** pasado.
- **Staging:** apto para continuar con la regresión y la ejecución de casos formales.
- **Casos de la Épica 1:** siguen en `Pendiente`.
- **Release a producción:** no aprobado todavía; falta ejecutar la regresión y el
  checklist de release.

## 5. Siguientes pasos

1. Ejecutar los casos de [`epic-01-fundamentos.md`](../test-cases/epic-01-fundamentos.md)
   y actualizar su estado con evidencia.
2. Completar la matriz de navegadores del plan de pruebas.
3. Confirmar el proyecto/DSN de Sentry para staging y producción.
4. Repetir el smoke test en el siguiente despliegue de staging.
