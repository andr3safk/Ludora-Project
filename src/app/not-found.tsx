import type { Metadata } from "next"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"

export const metadata: Metadata = {
  title: "Página no encontrada",
}

export default function NotFound() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center px-4 py-12">
      <h1 className="sr-only">Página no encontrada</h1>
      <EmptyState
        icon={Search01Icon}
        title="Página no encontrada"
        description="La página que buscas no existe o se movió. Vuelve al diario para seguir con tus juegos."
        action={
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
        }
        className="w-full max-w-lg border-solid"
      />
    </div>
  )
}
