"use client"

import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon, ArrowLeft01Icon, RefreshIcon } from "@hugeicons/core-free-icons"
import { Button, buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { cn } from "@/lib/utils"

type RouteErrorProps = {
  error: Error & { digest?: string }
  onRetry: () => void
  fullPage?: boolean
}

/**
 * UI compartida por los error boundaries de ruta.
 *
 * Nunca muestra el mensaje técnico del error: solo un mensaje en español y,
 * si existe, el `digest` que permite localizar el evento en Sentry.
 */
export function RouteError({
  error,
  onRetry,
  fullPage = false,
}: RouteErrorProps) {
  return (
    <div
      className={cn(
        "flex w-full justify-center",
        fullPage && "min-h-dvh items-center px-4 py-12",
      )}
    >
      <h1 className="sr-only">Error</h1>
      <EmptyState
        icon={Alert02Icon}
        title="Algo salió mal"
        description="No pudimos cargar esta pantalla. Inténtalo de nuevo; si el problema continúa, vuelve más tarde."
        action={
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={onRetry} size="lg">
                <HugeiconsIcon
                  icon={RefreshIcon}
                  strokeWidth={2}
                  data-icon="inline-start"
                  aria-hidden="true"
                />
                Reintentar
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
            {error.digest ? (
              <p className="text-xs text-muted-foreground">
                Código de referencia:{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                  {error.digest}
                </code>
              </p>
            ) : null}
          </div>
        }
        className={cn("w-full max-w-lg border-solid", !fullPage && "mx-auto")}
      />
    </div>
  )
}
