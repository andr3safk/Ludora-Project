import "server-only"

import { NextResponse } from "next/server"
import { unstable_rethrow } from "next/navigation"
import { logger } from "@/lib/logger"

export type ApiErrorBody = {
  error: {
    code: string
    message: string
  }
}

/**
 * Respuesta de error uniforme para route handlers.
 *
 * El cliente solo recibe un código estable y un mensaje en español; los
 * detalles técnicos se quedan en el logger y en Sentry.
 */
export function apiError(status: number, code: string, message: string) {
  return NextResponse.json<ApiErrorBody>(
    {
      error: {
        code,
        message,
      },
    },
    { status },
  )
}

type RouteHandler<Args extends unknown[]> = (
  ...args: Args
) => Response | Promise<Response>

/**
 * Envuelve un route handler para capturar cualquier excepción no controlada.
 *
 * Registra el error con el logger (que a su vez lo reporta a Sentry cuando es
 * un `Error`) y responde con un 500 genérico, sin filtrar detalles internos.
 */
export function withErrorHandling<Args extends unknown[]>(
  handler: RouteHandler<Args>,
): RouteHandler<Args> {
  return async (...args: Args) => {
    try {
      return await handler(...args)
    } catch (error) {
      // No interceptar errores internos de Next (notFound, redirect,
      // `connection()` durante el prerender...). Deben seguir su flujo.
      unstable_rethrow(error)

      const normalizedError =
        error instanceof Error
          ? error
          : new Error("Error no controlado en route handler")

      logger.error("Error no controlado en route handler", normalizedError, {
        originalError: error,
      })

      return apiError(
        500,
        "INTERNAL_ERROR",
        "Ocurrió un error inesperado. Inténtalo de nuevo.",
      )
    }
  }
}
