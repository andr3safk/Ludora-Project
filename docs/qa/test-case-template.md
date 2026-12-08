# Plantilla de caso de prueba

> Copiar un bloque por caso. El ID debe ser único y estable.

## ID

`TC-<ÁREA>-NNN`

Áreas sugeridas:

| Área | Uso |
| --- | --- |
| `API` | Route handlers y contratos de API |
| `NAV` | Navegación, layouts y responsive |
| `THEME` | Tema claro, oscuro y sistema |
| `ERR` | 404 y páginas de error |
| `A11Y` | Accesibilidad básica |
| `DESIGN` | Sistema de diseño y rutas internas |
| `CI` | Integración continua |
| `AUTH` | Registro, login y sesión |
| `DIARY` | Diario y entradas |

## Historia de Jira

Épica e historia a la que pertenece. Ejemplo: `Épica 1 · Historia 1.5 — Sistema de diseño (LP-20)`.

## Título

Resumen en una línea de qué se comprueba.

## Tipo

Funcional / API / E2E / Regresión / Smoke / Accesibilidad / Responsive / CI.

## Prioridad

P1 / P2 / P3 / P4 según el plan de pruebas.

## Precondiciones

- Entorno:
- Rama o commit:
- Datos de prueba:
- Sesión o permisos:
- Configuración especial:

## Pasos

| # | Acción | Resultado esperado del paso |
| --- | --- | --- |
| 1 | | |
| 2 | | |
| 3 | | |

Los pasos deben ser ejecutables por otra persona sin interpretar el código. Si un paso
necesita un comando, incluirlo completo.

## Resultado esperado final

Qué debe observarse al terminar. Si aplica, incluir código HTTP, texto visible, URL,
clase CSS, atributo ARIA o estructura JSON.

## ¿Automatizable?

- **Sí**: indicar herramienta y archivo previsto, por ejemplo `Playwright` en
  `tests/navigation.spec.ts`.
- **Parcial**: explicar qué parte se automatiza y qué parte queda manual.
- **No**: justificar (por ejemplo, comprobar ausencia de parpadeo visual).

## Estado

`Pendiente` / `En ejecución` / `Pasado` / `Fallido` / `Bloqueado`.

Reglas:

- `Pendiente`: todavía no se ejecutó.
- `Pasado`: se ejecutó y hay evidencia adjunta.
- `Fallido`: se ejecutó y no cumple; debe existir un bug report asociado.
- `Bloqueado`: no se puede ejecutar por una dependencia externa; explicar cuál.

## Evidencia

- Fecha y persona que ejecutó:
- Entorno y commit:
- Captura, log, respuesta o enlace a Sentry:
- Bug asociado (si falla):
- Notas:
