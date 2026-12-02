"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import * as Sentry from "@sentry/nextjs"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Alert02Icon,
  ArrowLeft01Icon,
  CheckmarkCircle02Icon,
  CloudOffIcon,
} from "@hugeicons/core-free-icons"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

class SentryExampleFrontendError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "SentryExampleFrontendError"
  }
}

export function SentryExampleClient() {
  const [hasSentError, setHasSentError] = useState(false)
  const [isConnected, setIsConnected] = useState(true)
  const [isSending, setIsSending] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function checkConnectivity() {
      const status = await Sentry.diagnoseSdkConnectivity()
      const connected =
        status !== "sentry-unreachable" &&
        status !== "no-client-active" &&
        status !== "no-dsn-configured"

      if (!cancelled) {
        setIsConnected(connected)
      }
    }

    void checkConnectivity()

    return () => {
      cancelled = true
    }
  }, [])

  async function handleClick() {
    setIsSending(true)

    try {
      const response = await fetch("/api/sentry-example-api")
      setHasSentError(!response.ok)
    } catch {
      setHasSentError(false)
    } finally {
      setIsSending(false)
    }

    throw new SentryExampleFrontendError(
      "Error intencionado del cliente para probar Sentry.",
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center gap-6 px-4 py-12">
      <div className="space-y-1">
        <p className="text-sm font-medium text-primary-text">Diagnóstico</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
          Página de ejemplo de Sentry
        </h1>
        <p className="text-muted-foreground">
          Solo disponible en local y preview. Lanza un error controlado para
          comprobar que Sentry recibe eventos del cliente y del servidor.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Prueba de integración</CardTitle>
          <CardDescription>
            El botón llama a la API de ejemplo y después lanza un error en el
            navegador. Ambos eventos deberían aparecer en tu proyecto de Sentry.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={handleClick}
              disabled={!isConnected || isSending}
              size="lg"
            >
              <HugeiconsIcon
                icon={Alert02Icon}
                strokeWidth={2}
                data-icon="inline-start"
                aria-hidden="true"
              />
              {isSending ? "Enviando…" : "Lanzar error de prueba"}
            </Button>
            <Link
              href="/diary"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                strokeWidth={2}
                data-icon="inline-start"
                aria-hidden="true"
              />
              Volver al diario
            </Link>
          </div>

          {!isConnected ? (
            <p className="flex items-center gap-2 text-sm text-destructive">
              <HugeiconsIcon
                icon={CloudOffIcon}
                strokeWidth={2}
                className="size-4"
                aria-hidden="true"
              />
              No se pudo conectar con Sentry. Revisa tu conexión o un bloqueador
              de anuncios.
            </p>
          ) : null}

          {hasSentError ? (
            <p className="flex items-center gap-2 text-sm text-success">
              <HugeiconsIcon
                icon={CheckmarkCircle02Icon}
                strokeWidth={2}
                className="size-4"
                aria-hidden="true"
              />
              El error de servidor se envió. Revisa Sentry para ver los eventos.
            </p>
          ) : null}

          <p className="text-xs text-muted-foreground">
            En producción esta página y su API devuelven 404.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
