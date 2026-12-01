import type { Metadata } from "next"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { BookOpen01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"

export const metadata: Metadata = {
  title: "Diario",
}

export default function DiaryPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
          Diario
        </h1>
        <p className="text-muted-foreground">
          Tus juegos, reseñas y notas del año.
        </p>
      </header>

      <EmptyState
        icon={BookOpen01Icon}
        title="Aún no has agregado nada"
        description="Busca un juego y registra tu primera entrada para empezar tu diario."
        action={
          <Link href="/search" className={buttonVariants()}>
            <HugeiconsIcon
              icon={Search01Icon}
              strokeWidth={2}
              data-icon="inline-start"
              aria-hidden="true"
            />
            Buscar juegos
          </Link>
        }
      />
    </div>
  )
}
