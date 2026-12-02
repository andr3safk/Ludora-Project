import * as Sentry from "@sentry/nextjs"
import { connection } from "next/server"
import { apiError, withErrorHandling } from "@/lib/api/errors"

class SentryExampleAPIError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "SentryExampleAPIError"
  }
}

// Ruta de ejemplo para comprobar que Sentry recibe errores del servidor.
// En producción se oculta para no exponer herramientas de diagnóstico.
export const GET = withErrorHandling(async () => {
  await connection()

  if (process.env.VERCEL_ENV === "production") {
    return apiError(404, "NOT_FOUND", "No encontrado.")
  }

  Sentry.logger.info("Ruta de ejemplo de Sentry llamada")

  throw new SentryExampleAPIError(
    "Error intencionado del backend para probar Sentry.",
  )
})
