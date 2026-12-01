import type { ErrorEvent } from "@sentry/nextjs"
import { isSensitiveKey, redactSensitiveValue } from "./redaction"

/**
 * Elimina la query string de una URL sin depender de que sea absoluta.
 * Se aplica a `request.url` para no enviar parámetros sensibles a Sentry.
 */
function stripQueryString(url: string): string {
  const queryIndex = url.indexOf("?")

  return queryIndex === -1 ? url : url.slice(0, queryIndex)
}

/**
 * Limpieza de privacidad aplicada antes de enviar cualquier evento a Sentry.
 *
 * - Elimina cookies, query strings y variables de entorno de la request.
 * - Elimina cabeceras sensibles (`Authorization`, `Cookie`, API keys...).
 * - Elimina la información de usuario.
 * - Redacta claves sensibles en `extra`, `contexts`, `breadcrumbs`, `tags`,
 *   `request.data` y variables de stack frames.
 */
export function scrubSentryEvent(event: ErrorEvent): ErrorEvent {
  const request = event.request

  if (request) {
    delete request.cookies
    delete request.query_string
    delete request.env

    if (request.url) {
      request.url = stripQueryString(request.url)
    }

    if (request.headers) {
      request.headers = Object.fromEntries(
        Object.entries(request.headers).filter(([key]) => !isSensitiveKey(key)),
      )
    }
  }

  delete event.user

  return redactSensitiveValue(event) as ErrorEvent
}

/**
 * Opciones comunes de Sentry para servidor, edge y cliente.
 *
 * Sentry solo se inicializa en builds de producción con DSN. En desarrollo
 * local no se envía nada, aunque exista un DSN configurado.
 */
export function getSentryOptions() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN
  const enabled = process.env.NODE_ENV === "production" && Boolean(dsn)

  return {
    dsn,
    enabled,
    environment:
      process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV ?? "local",
    sendDefaultPii: false,
    dataCollection: {
      userInfo: false,
      stackFrameVariables: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      httpBodies: [] as [],
      httpHeaders: false,
      cookies: false,
      urlQueryParams: false,
    },
    beforeSend(event: ErrorEvent) {
      return scrubSentryEvent(event)
    },
  }
}
