# Matriz de trazabilidad

**Regla:** cada historia nueva debe añadir sus casos en `docs/qa/test-cases/` y una fila
en esta matriz. Un caso solo pasa a `Pasado` cuando se ejecutó y tiene evidencia.

**Leyenda de estados:**

| Estado | Significado |
| --- | --- |
| Pendiente | El caso existe, pero no se ejecutó. |
| En ejecución | Se está ejecutando en este momento. |
| Pasado | Se ejecutó y cumple; hay evidencia. |
| Fallido | Se ejecutó y no cumple; tiene bug asociado. |
| Bloqueado | No se puede ejecutar por una dependencia externa. |
| No cubierto | La historia todavía no tiene casos ejecutables. |

## Épica 1 — Fundamentos

| Historia de Jira | Casos de prueba | Tipo | Estado | Última ejecución / evidencia |
| --- | --- | --- | --- | --- |
| Épica 1 · Historia 1.3 — CI/CD y entornos (LP-18) | `TC-API-001`, `TC-API-002`, `TC-CI-001`, `TC-CI-002` | API / CI | 2 Pasado / 2 Pendiente | 2026-12-07, commit `7e0a4ee`; [evidencia de API](./evidence/TC-API-001-health.json), [cabeceras](./evidence/TC-API-001-health-headers.txt) |
| Épica 1 · Historia 1.4 — Modelo de datos y Supabase | Sin casos en esta entrega | Datos / RLS | No cubierto | Se cubrirá con migraciones y pruebas de RLS cuando existan |
| Épica 1 · Historia 1.5 — Sistema de diseño (LP-20) | `TC-NAV-001`, `TC-NAV-002`, `TC-THEME-001`, `TC-THEME-002`, `TC-A11Y-001`, `TC-DESIGN-001` | Funcional / Responsive / A11y | Pendiente | — |
| Épica 1 · Historia 1.6 — Errores y logging (LP-21) | `TC-ERR-001`, `TC-ERR-002`, `TC-ERR-003`, `TC-ERR-004` | Funcional / Seguridad | Pendiente | — |

**Totales de la Épica 1:** 14 casos; 2 Pasado; 12 Pendiente; 0 Fallido; 0 Bloqueado.

Archivo de casos: [`test-cases/epic-01-fundamentos.md`](./test-cases/epic-01-fundamentos.md).

### Smoke de staging

| Fecha | Entorno | Commit | Resultado | Informe |
| --- | --- | --- | --- | --- |
| 2026-12-02 23:30 | Preview (`preview`) | `7e0a4ee` | Pasado con observaciones | [`runs/2026-12-02-smoke-staging.md`](./runs/2026-12-02-smoke-staging.md) |

> El smoke test no marca como pasados los casos de la Épica 1. Estado actual: 2
> `Pasado` y 12 `Pendiente`; solo se marca un caso con evidencia propia.

## Épica 2 — Registro, verificación, login y sesión

| Historia de Jira | Casos de prueba | Tipo | Estado | Última ejecución / evidencia |
| --- | --- | --- | --- | --- |
| Épica 2 · Historia 2.1 — Registro con verificación de correo (LP-22) | `TC-AUTH-001` a `TC-AUTH-020` | Funcional / E2E / Accesibilidad / Responsive / Seguridad | Pendiente | — |
| Épica 2 · Historia 2.2 — Login, sesión y rutas privadas (LP-23) | `TC-AUTH-021` a `TC-AUTH-039` | Funcional / Seguridad / E2E / Accesibilidad / Responsive | Pendiente | — |

**Totales de la Épica 2:** 39 casos; 0 Pasado; 39 Pendiente; 0 Fallido; 0 Bloqueado.

Archivos de casos:

- [`test-cases/epic-02-registro.md`](./test-cases/epic-02-registro.md)
- [`test-cases/epic-02-login.md`](./test-cases/epic-02-login.md)

> Las implementaciones de LP-22 y LP-23 ya están en el código, pero sus casos todavía
> no se ejecutaron con evidencia. No se marca ninguno como `Pasado` sin evidencia.

## Épica 16 — Base de QA (LP-88, esta entrega)

| Historia de Jira | Entregable | Tipo | Estado | Notas |
| --- | --- | --- | --- | --- |
| Épica 16 · Historia 16.1 — Plan de pruebas | `docs/qa/test-plan.md` | Documentación | Entregado | Sin ejecución de pruebas |
| Épica 16 · Historia 16.2 — Plantillas de bug y caso | `docs/qa/bug-report-template.md`, `docs/qa/test-case-template.md` | Documentación | Entregado | Sin ejecución de pruebas |
| Épica 16 · Historia 16.5 — Smoke, release y trazabilidad | `docs/qa/smoke-test.md`, `docs/qa/release-checklist.md`, `docs/qa/traceability-matrix.md` | Documentación | Entregado | Sin ejecución de pruebas |

> Esta sección documenta los artefactos de QA; no son casos de prueba ejecutados. De
> los casos de la Épica 1, 2 están `Pasado` y 12 siguen `Pendiente`.

## Próximas historias

Cuando se implementen agregar al diario, búsqueda en RAWG o estadísticas, añadir aquí:

| Historia de Jira | Casos de prueba | Tipo | Estado | Evidencia |
| --- | --- | --- | --- | --- |
| (pendiente) | `TC-DIARY-001` … | E2E / funcional | Pendiente | — |

## Cómo actualizar esta matriz

1. Crear o actualizar el archivo de casos de la historia.
2. Añadir una fila con la historia, los IDs y el tipo.
3. Ejecutar los casos y cambiar el estado solo con evidencia.
4. Si un caso falla, enlazar el bug con `bug-report-template.md`.
5. Al cerrar el release, revisar que no queden `Pendiente` en P1/P2.
