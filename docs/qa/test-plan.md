# Plan de pruebas de Ludora

**Estado:** base de QA para las Épicas 1 y 2.
**Responsable:** una persona que alterna desarrollo y QA.
**Ámbito:** app web responsive de Ludora (Next.js 16, React 19, Supabase, Vercel).

## 1. Objetivo

Definir un proceso de QA ligero, repetible y proporcional al tamaño del proyecto:
detectar regresiones antes de que lleguen a producción, dejar evidencia de lo probado
y evitar que una persona marque como “pasado” algo que no ejecutó.

La QA no sustituye al desarrollo: lo cierra. Cada historia termina cuando sus casos
están ejecutados, la matriz de trazabilidad está actualizada y no quedan bugs
críticos ni altos abiertos.

## 2. Alcance

### Qué se prueba

- Rutas y layouts actuales: `/`, `/diary`, `/search`, `/stats`, `/profile` y `/design`
  (esta última solo fuera de producción).
- API pública de salud: `GET /api/health`.
- Página 404 y páginas de error (`error.tsx`, `(app)/error.tsx`, `global-error.tsx`).
- Tema claro, oscuro y sistema, incluido el primer render sin parpadeo.
- Navegación responsive: barra inferior en móvil y lateral desde `md`.
- Accesibilidad básica: teclado, foco visible, etiquetas, jerarquía de títulos y
  contraste según `docs/design-system.md`.
- CI: lint, typecheck, tests y build en GitHub Actions.
- Observabilidad mínima: Sentry recibe eventos en staging, `/api/health` identifica
  entorno y commit, y no se exponen secretos.

### Qué no se prueba en esta entrega

- Registro (LP-22) y login/sesión (LP-23): ya están implementados, pero sus casos
  siguen `Pendiente` y no se consideran probados en esta entrega. Recuperación de
  contraseña y login social: aún no existen.
- Crear, editar o borrar entradas del diario: aún no existen.
- Búsqueda real en RAWG, caché y límites de la API: aún no está integrada.
- Estadísticas con datos reales, resumen anual, listas, social, importaciones y PWA.
- Películas y series: fase posterior.
- Pruebas de carga, estrés, penetración, compatibilidad con navegadores fuera de la
  matriz y accesibilidad con lector de pantalla real.
- Migraciones de datos masivas o recuperación ante desastres.

Cuando una de estas funcionalidades se implemente, se añaden sus casos en
`docs/qa/test-cases/` y se actualiza la matriz de trazabilidad.

## 3. Entornos

| Entorno | Rama | URL | Base de datos | Sentry | Uso |
| --- | --- | --- | --- | --- | --- |
| Local | rama actual | `http://localhost:3000` | `.env.local` / Supabase local o de pruebas | Desactivado salvo build de producción con DSN | Desarrollo y pruebas rápidas |
| Staging | `develop` | URL de Preview de Vercel | La configurada en Preview | Entorno `preview` si hay DSN | Validación antes de `main` |
| Producción | `main` | Dominio de producción | Supabase de producción | Entorno `production` | Usuarios reales; solo smoke y verificación |

En todos los casos, el commit desplegado se consulta con:

```bash
curl -s https://<url>/api/health
```

La respuesta incluye `environment` y `commit` (7 caracteres). Ese commit se anota en
el reporte de bug y en la evidencia de la prueba.

Reglas de seguridad:

- No se ejecutan pruebas destructivas en producción.
- No se usan datos personales reales en staging.
- No se pegan cookies, tokens ni valores de `.env.local` en capturas, issues o
  reportes.
- Si una prueba necesita una cuenta, se usa una cuenta de QA creada para ello.

## 4. Estrategia y tipos de prueba

La estrategia sigue una pirámide: muchas pruebas unitarias baratas, pocas pruebas
E2E para los flujos que rompen el producto y pruebas manuales donde la percepción
visual o la accesibilidad importan.

| Tipo | Herramienta | Qué cubre | Cuándo |
| --- | --- | --- | --- |
| Unitaria | Vitest | Helpers, validación de entorno, logger, errores de API, redacción de datos | En cada PR y en local |
| E2E | Playwright | Flujos críticos: registro y login (implementados; sus casos siguen pendientes), agregar al diario cuando exista; navegación y 404 cuando se cree la infraestructura | Antes de release y en los flujos críticos |
| Smoke | Manual | Que el despliegue de staging responde y lo esencial sigue en pie | Después de cada despliegue a staging |
| Regresión | Manual + E2E | Lo ya construido que puede romperse con un cambio | Antes de pasar a `main` |
| Exploratoria | Manual | Riesgos, UX, estados raros y combinaciones no previstas | Por historia o al cerrar una épica |
| Accesibilidad | Manual + Playwright | Teclado, foco, etiquetas, contraste, orden de lectura | En cada historia de UI |
| Responsive | Manual + Playwright | 360, 768 y 1280 px; claro y oscuro; barra inferior y lateral | En cada historia de UI |

### Política de automatización

- La lógica que se pueda probar sin navegador va a Vitest.
- Los flujos críticos de negocio van a Playwright. No se automatiza cada detalle
  visual: eso se revisa a mano.
- Un caso manual puede convertirse en E2E cuando se repite en cada release o cuando
  ya rompió producción.
- El registro de LP-22 ya está implementado y tiene un E2E inicial en
  `tests/e2e/register.spec.ts`, pero los 20 casos de QA siguen pendientes. Login y
  diario aún no existen; cuando existan, su E2E es obligatoria antes de cerrar la
  historia.
- No se marca un caso como automatizado si no existe el test y no se ha ejecutado.

### Cuándo se ejecuta la QA

- **Cada historia:** sus casos P1 y P2 se ejecutan antes de cerrarla o de hacer merge.
  No se acumulan para el final del sprint.
- **Cada despliegue a staging:** smoke test de 10 minutos.
- **Fin de sprint:** regresión completa de los casos de las historias del sprint, smoke
  test y checklist de release. Esta regresión es una red de seguridad; no sustituye la
  ejecución por historia.

La QA exhaustiva de fin de sprint sirve para detectar regresiones entre historias, no
para descubrir por primera vez si una historia funciona.

## 5. Matriz mínima de dispositivos y navegadores

| Dispositivo | Navegador | Ancho de referencia | Temas | Cobertura |
| --- | --- | --- | --- | --- |
| Escritorio | Chrome última versión | 1280 px | Claro, oscuro y sistema | Completa |
| Escritorio | Firefox última versión | 1280 px | Claro y oscuro | Completa |
| iPhone | Safari iOS 17+ | 360 px (mínimo) y 390 px | Claro y oscuro | Completa en release; smoke en cada despliegue |
| Android | Chrome última versión | 360 px y 412 px | Claro y oscuro | Completa en release |
| Tablet | Chrome o Firefox | 768 px | Claro y oscuro | Responsive y navegación |

Reglas:

- 360 px es el mínimo aceptado. Si algo se rompe ahí, es un bug de responsive.
- 768 px es el breakpoint `md`: debe cambiar de barra inferior a lateral.
- 1280 px es la referencia de escritorio.
- Safari en iPhone se valida en dispositivo real antes de un release; para smoke se
  acepta emulación si no hay dispositivo disponible.
- El modo sistema se prueba cambiando `prefers-color-scheme` en el navegador o en el
  sistema operativo.

## 6. Roles y separación

### Desarrollador

- Implementa la historia y sus pruebas unitarias.
- Ejecuta `pnpm check` antes de pedir revisión.
- Corrige bugs y añade el caso de regresión cuando corresponda.
- No marca casos de QA como pasados.

### QA

- Revisa criterios de aceptación y casos de la historia.
- Ejecuta los casos en staging, no solo en local.
- Reporta bugs con `bug-report-template.md`.
- Actualiza la matriz de trazabilidad y el estado de los casos.
- Decide si el release cumple los criterios de salida.

### Cómo separar los roles cuando es la misma persona

1. Termina el código y ejecuta `pnpm check`.
2. Cambia de “gorra”: deja de mirar el diff como autor y usa el caso escrito.
3. Espera a que el despliegue de staging esté listo; no valides contra el servidor
   de desarrollo si el caso dice staging.
4. Ejecuta el caso paso a paso y adjunta evidencia. No completes resultados de
   memoria.
5. Si encuentras un bug, no lo arregles en el mismo momento sin registrarlo: primero
   crea el reporte, luego corrige.
6. Si es posible, pide una revisión rápida a otra persona para los cambios de mayor
   riesgo (RLS, auth, migraciones).

## 7. Severidad

| Severidad | Definición | Ejemplos en Ludora |
| --- | --- | --- |
| Crítica | Pérdida de datos, brecha de seguridad, caída total o exposición de secretos. Bloquea el release. | RLS permite leer el diario de otro usuario; `/api/health` devuelve `DATABASE_URL`; producción entera devuelve 500. |
| Alta | Flujo principal roto o sin workaround razonable. Bloquea el release. | No se puede iniciar sesión; no se puede agregar una entrada al diario; la navegación desaparece en móvil. |
| Media | Funcionalidad parcial, error con workaround o problema visual importante. | El tema no persiste al recargar; el enlace de la 404 lleva a una ruta equivocada; el layout se desborda a 768 px. |
| Baja | Cosmético o molesto, sin impacto funcional. | Typo en un texto, icono desalineado, hover poco claro. |

La severidad describe el impacto. No se sube por prisa ni se baja para poder cerrar
un release.

## 8. Prioridad

| Prioridad | Cuándo usarla | Ejemplo |
| --- | --- | --- |
| P1 | Se corrige ya; bloquea release o afecta a seguridad/datos. | RLS rota o login caído. |
| P2 | Debe entrar en el siguiente release; impacto alto o medio con workaround. | Error 500 en `/diary` para algunos usuarios. |
| P3 | Backlog priorizado; se corrige cuando haya hueco. | Tema no persiste, pero se puede volver a seleccionar. |
| P4 | Cosmético; no bloquea. | Texto con tilde incorrecta. |

Severidad y prioridad son independientes: un bug crítico siempre es P1; un bug bajo
puede ser P2 si afecta a una demo importante.

## 9. Criterios de entrada y salida

### Entrada a QA

- [ ] La historia tiene criterios de aceptación claros.
- [ ] El código está en la rama de la historia y el CI está en verde.
- [ ] Staging tiene el despliegue del commit que se va a probar.
- [ ] Las variables de entorno necesarias están configuradas en el entorno correcto.
- [ ] Existen datos de prueba o una cuenta de QA.
- [ ] Los casos de prueba de la historia están escritos y en estado “Pendiente”.
- [ ] No hay un bug crítico conocido que impida empezar.

### Salida de QA

- [ ] Todos los casos P1 y P2 se ejecutaron.
- [ ] No quedan bugs críticos ni altos abiertos.
- [ ] Los bugs medios tienen workaround documentado o están aceptados para el release.
- [ ] El smoke test de staging pasó.
- [ ] La matriz de trazabilidad está actualizada.
- [ ] Hay nota de versión o resumen de cambios.
- [ ] Cada caso “Pasado” tiene evidencia: captura, log, respuesta de API, enlace a
      Sentry o commit probado.

## 10. Riesgos principales

| Riesgo | Impacto | Cómo se controla |
| --- | --- | --- |
| RLS mal configurada en Supabase | Un usuario podría leer o modificar datos de otro. Es crítico. | Revisar políticas por tabla; probar con dos usuarios; casos negativos antes de exponer auth/diario. |
| Pausa del proyecto de Supabase por inactividad | La app deja de responder o falla el login. | Revisar estado antes de un release; hacer smoke periódico; documentar el plan de reactivación. |
| Límites del plan gratuito de RAWG | La búsqueda puede fallar o devolver 429. | Usar caché en servidor; probar respuesta 429; mostrar estado de error; no llamar a RAWG desde el cliente. |
| Límites del plan Hobby de Vercel | Builds, ancho de banda o invocaciones limitadas. | Vigilar consumo; evitar builds innecesarios; smoke después de cada despliegue; revisar límites antes de crecer. |
| Secretos en el cliente o en logs | Exposición de claves. | Revisar que solo las `NEXT_PUBLIC_*` lleguen al navegador; no loggear datos sensibles; revisar `/api/health` y Sentry. |

## 11. Métricas

| Métrica | Fórmula | Objetivo |
| --- | --- | --- |
| Casos ejecutados vs pasados | `pasados / ejecutados × 100` | 100 % en P1/P2; ≥ 95 % en el total del release |
| Bugs abiertos por severidad | Conteo por crítica, alta, media y baja | 0 críticos y 0 altos al pasar a `main` |
| Bugs escapados a producción | Bugs encontrados en producción / bugs del release | 0 críticos o altos; revisar cada escape en la retro |
| Cobertura de flujos críticos | Flujos críticos con E2E / flujos críticos existentes | 100 % cuando los flujos estén implementados |

Las métricas se registran por release. Un caso no ejecutado no cuenta como pasado.

## 12. Artefactos

- Plantilla de bug: [`bug-report-template.md`](./bug-report-template.md)
- Plantilla de caso: [`test-case-template.md`](./test-case-template.md)
- Casos de la Épica 1: [`test-cases/epic-01-fundamentos.md`](./test-cases/epic-01-fundamentos.md)
- Casos de la Épica 2 (registro): [`test-cases/epic-02-registro.md`](./test-cases/epic-02-registro.md)
- Casos de la Épica 2 (login y sesión): [`test-cases/epic-02-login.md`](./test-cases/epic-02-login.md)
- Smoke test: [`smoke-test.md`](./smoke-test.md)
- Checklist de release: [`release-checklist.md`](./release-checklist.md)
- Matriz de trazabilidad: [`traceability-matrix.md`](./traceability-matrix.md)
- Informes de ejecución: [`runs/`](./runs/)
