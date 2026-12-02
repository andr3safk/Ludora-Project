# Observabilidad de Ludora

Ludora usa Sentry para errores, un logger de servidor para logs estructurados y un
formato uniforme para los errores de las rutas de API. Todo está pensado para no
enviar datos personales ni secretos.

## Sentry

### Configuración

La configuración vive en:

- `sentry.server.config.ts` (runtime Node.js)
- `sentry.edge.config.ts` (runtime Edge)
- `src/instrumentation-client.ts` (navegador)
- `src/lib/sentry.ts` (opciones compartidas y limpieza de eventos)

Sentry **solo se inicializa** cuando se cumplen las dos condiciones:

1. `NODE_ENV === "production"`.
2. Existe `NEXT_PUBLIC_SENTRY_DSN`.

En desarrollo local no se envía nada aunque haya un DSN configurado. En Preview y
Production de Vercel sí está activo si el DSN existe.

El entorno de Sentry se calcula como:

```text
NEXT_PUBLIC_VERCEL_ENV ?? NODE_ENV
```

Para separar staging de producción hay que definir `NEXT_PUBLIC_VERCEL_ENV` a mano
en Vercel (`production` o `preview`). Vercel no la inyecta automáticamente.

### Privacidad

La configuración aplica varias capas de protección:

- `sendDefaultPii: false`.
- Sin Session Replay y sin tracing.
- `dataCollection` desactiva información de usuario, cabeceras, cookies, cuerpos
  HTTP, query params, variables de GraphQL/genAI, datos de base de datos, colas y
  variables locales de los stack frames.
- `beforeSend` elimina de la request las cookies, la query string y `env`, quita
  cabeceras sensibles (`Authorization`, `Cookie`, API keys...) y borra `user`.
- `beforeSend` redacta de forma recursiva claves sensibles en `extra`, `contexts`,
  `breadcrumbs`, `tags`, `request.data` y el resto del evento.
- Nunca se envían valores de variables de entorno.

La lista de claves sensibles está en `src/lib/redaction.ts` y se comparte con el
logger. Si añades una integración que pueda incluir secretos en un campo nuevo,
añade la clave al patrón o límpiala explícitamente en `scrubSentryEvent`.

El matcher es deliberadamente conservador: claves que contengan términos como
`token` o `session` se redactan aunque sean benignas. Se prioriza no filtrar
secretos sobre conservar todo el contexto de diagnóstico.

### Source maps

Los source maps solo se suben si están definidos:

- `SENTRY_AUTH_TOKEN`
- `SENTRY_ORG`
- `SENTRY_PROJECT`

Si falta cualquiera de los tres, `next.config.ts` desactiva la subida y el build
sigue funcionando. Esto es lo que ocurre en CI, donde no hay token. El token es
solo de build: no se necesita en runtime y nunca debe llevar el prefijo
`NEXT_PUBLIC_`.

El wizard de Sentry puede crear `.env.sentry-build-plugin` en local. Ese archivo
contiene el token, está ignorado por git y no debe imprimirse ni versionarse.

### Probar en staging

1. Despliega una rama a Preview con `NEXT_PUBLIC_SENTRY_DSN` configurado.
2. Abre `/sentry-example-page`.
3. Pulsa **Lanzar error de prueba**.
4. Comprueba en Sentry que aparecen el error del cliente y el de la API.

La página y `/api/sentry-example-api` devuelven 404 cuando `VERCEL_ENV` es
`production`. No son herramientas accesibles en producción.

### Qué hacer ante un error en producción

1. Busca el evento en Sentry por entorno, release o por el **código de referencia**
   que muestra la pantalla de error (`error.digest`).
2. Revisa el stack trace y los source maps. Si no hay source maps, comprueba que el
   build tenía `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y `SENTRY_PROJECT`.
3. Correlaciona con los logs de Vercel. En producción el logger escribe una línea
   JSON por evento con `level`, `message`, `timestamp` y `context`.
4. Si el error necesita más contexto, añade identificadores no sensibles (por
   ejemplo un `entryId`), nunca emails, tokens ni cuerpos completos.

### Rotar el token

Si el token se filtra o hay que rotarlo:

1. Revoca el token en Sentry (Settings → Auth Tokens).
2. Crea uno nuevo con permisos para el proyecto.
3. Actualiza `SENTRY_AUTH_TOKEN` en Vercel (Production y Preview) y en local.
4. Genera un nuevo despliegue.
5. Verifica que los source maps siguen subiendo en el siguiente build.

Nunca hagas commit del token ni lo pegues en un issue o en un chat.

## Logger de servidor

`src/lib/logger.ts` es exclusivo de servidor (`server-only`) y expone:

```ts
logger.debug(message, context?)
logger.info(message, context?)
logger.warn(message, context?)
logger.error(message, error?, context?)
```

- En producción escribe una línea JSON por log con `level`, `message`, `timestamp`
  y, si existe, `context`.
- En local usa un formato legible.
- Redacta claves sensibles de forma recursiva y sustituye referencias circulares
  por `"[Circular]"`.
- `logger.error` reporta a Sentry cuando recibe un `Error`.

No uses `console.log` con datos de usuario. Si necesitas loggear algo en servidor,
usa el logger.

## Errores de API

`src/lib/api/errors.ts` ofrece:

- `apiError(status, code, message)`: respuesta uniforme
  `{ error: { code, message } }`.
- `withErrorHandling(handler)`: envuelve un route handler, reenvía los errores
  internos de Next (`notFound`, `redirect`, `connection()` durante el prerender),
  registra el resto con el logger/Sentry y responde un 500 genérico en español.

Todos los route handlers deben ir envueltos:

```ts
export const GET = withErrorHandling(async () => {
  // ...
})
```

El cliente nunca recibe el mensaje técnico ni el stack. Solo el código estable y
el mensaje en español.

## Páginas de error

- `src/app/not-found.tsx`: 404 con enlace al diario.
- `src/app/error.tsx`: error de ruta a pantalla completa.
- `src/app/(app)/error.tsx`: error de ruta dentro del layout de la app.
- `src/app/global-error.tsx`: error del layout raíz. Incluye su propio `<html>` y
  `<body>`, importa los estilos globales y respeta el tema claro/oscuro guardado.

Las pantallas muestran un mensaje genérico y, si existe, `error.digest` como
**Código de referencia**. No muestran `error.message` ni detalles técnicos.

## Variables relacionadas

| Variable                 | Uso                                              | Secreta |
| ------------------------ | ------------------------------------------------ | ------- |
| `NEXT_PUBLIC_SENTRY_DSN` | Activa Sentry en producción y preview            | No      |
| `NEXT_PUBLIC_VERCEL_ENV` | Distingue `production` de `preview`              | No      |
| `SENTRY_AUTH_TOKEN`      | Subida de source maps en el build                | Sí      |
| `SENTRY_ORG`             | Organización de Sentry para el build             | No      |
| `SENTRY_PROJECT`         | Proyecto de Sentry para el build                 | No      |

Todas son opcionales. Sin DSN Sentry queda desactivado; sin token/org/project no
se suben source maps, pero el build pasa.
