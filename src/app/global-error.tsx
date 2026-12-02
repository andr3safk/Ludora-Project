"use client"

import { useEffect } from "react"
import * as Sentry from "@sentry/nextjs"
import { RouteError } from "@/components/errors/route-error"
import "./globals.css"

type GlobalErrorProps = {
  error: Error & { digest?: string }
  reset?: () => void
  retry?: () => void
}

export default function GlobalError({
  error,
  reset,
  retry,
}: GlobalErrorProps) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  useEffect(() => {
    // `global-error` sustituye al layout raíz, así que no hay ThemeProvider.
    // Aplicamos el tema guardado (o el del sistema) para respetar claro/oscuro.
    try {
      const stored = window.localStorage.getItem("theme")
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)",
      ).matches
      const isDark =
        stored === "dark" || ((!stored || stored === "system") && prefersDark)

      document.documentElement.classList.toggle("dark", isDark)
      document.documentElement.style.colorScheme = isDark ? "dark" : "light"
    } catch {
      // Si localStorage no está disponible, se mantiene el tema del sistema.
    }
  }, [])

  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <title>Error · Ludora</title>
      </head>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <RouteError
          error={error}
          onRetry={() => (retry ?? reset)?.()}
          fullPage
        />
      </body>
    </html>
  )
}
