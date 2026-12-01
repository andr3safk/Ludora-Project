import type { Metadata } from "next"
import { Search01Icon } from "@hugeicons/core-free-icons"
import { EmptyState } from "@/components/ui/empty-state"

export const metadata: Metadata = {
  title: "Buscar",
}

export default function SearchPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
          Buscar
        </h1>
        <p className="text-muted-foreground">
          Encuentra juegos para agregar a tu diario.
        </p>
      </header>

      <EmptyState
        icon={Search01Icon}
        title="Busca tu próximo juego"
        description="Muy pronto podrás buscar en el catálogo y agregar juegos a tu diario."
      />
    </div>
  )
}
