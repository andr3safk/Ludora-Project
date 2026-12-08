# Plantilla de reporte de bug

> Copiar esta plantilla en el issue o en el documento de QA. No borrar los campos:
> si algo no aplica, escribir “No aplica” o “Desconocido”.

## Título

`[Área] Resumen corto y específico`

Ejemplos reales de Ludora:

- `[Diario] El enlace “Buscar juegos” no navega a /search en Safari iOS`
- `[API] /api/health devuelve 500 cuando falta DATABASE_URL`
- `[Navegación] La barra inferior tapa el final del contenido a 360 px`

## Datos del reporte

| Campo | Valor |
| --- | --- |
| ID | BUG-AAAAMMDD-NN |
| Fecha | |
| Reportado por | |
| Estado | Nuevo / En revisión / Confirmado / En corrección / Resuelto / Cerrado |
| Historia o épica | |

## Entorno

| Campo | Valor |
| --- | --- |
| Entorno | Local / Staging (`develop`) / Producción (`main`) |
| URL exacta | |
| Commit desplegado | `commit` de `GET /api/health` (7 caracteres) |
| `environment` de `/api/health` | `local`, `preview` o `production` |
| Navegador y versión | |
| Sistema operativo | |
| Dispositivo | |
| Ancho de ventana | 360 / 768 / 1280 / otro |
| Tema | Claro / Oscuro / Sistema |
| Usuario o cuenta de QA | |

Cómo obtener el commit:

```bash
curl -s https://<url>/api/health
```

## Pasos para reproducir

1. Abrir…
2. Hacer clic en…
3. Introducir…
4. Observar…

Indicar si el bug es intermitente y, si se conoce, la frecuencia (por ejemplo,
“3 de 5 intentos”).

## Resultado esperado

Qué debería ocurrir según el criterio de aceptación o el comportamiento normal.

## Resultado actual

Qué ocurre realmente. Incluir el mensaje visible, el código HTTP o el estado de la
interfaz. No incluir mensajes técnicos internos si el usuario no debería verlos.

## Severidad

| Severidad | Cuándo |
| --- | --- |
| Crítica | Pérdida de datos, seguridad, caída total o secretos expuestos |
| Alta | Flujo principal roto sin workaround razonable |
| Media | Funcionalidad parcial o problema visual importante con workaround |
| Baja | Cosmético o molesto sin impacto funcional |

Severidad asignada: **Crítica / Alta / Media / Baja**

## Prioridad

| Prioridad | Cuándo |
| --- | --- |
| P1 | Se corrige ya; bloquea release o afecta a seguridad/datos |
| P2 | Debe entrar en el siguiente release |
| P3 | Backlog priorizado |
| P4 | Cosmético |

Prioridad asignada: **P1 / P2 / P3 / P4**

## Evidencia

- Captura o vídeo:
- Consola del navegador (sin cookies ni tokens):
- Petición y respuesta relevante (sin secretos):
- Enlace a Sentry:
- `error.digest` mostrado como “Código de referencia”:
- Enlace al caso de prueba relacionado:

## Notas y workaround

- ¿Se puede evitar el problema? Cómo.
- ¿Afecta a otros navegadores o anchos?
- ¿Se reproduce en local o solo en staging?
- ¿Hay algún dato de prueba necesario para reproducirlo?

## Cierre

- Corrección propuesta:
- PR o commit de la corrección:
- Caso de regresión añadido:
- Verificado por:
- Fecha de verificación:
