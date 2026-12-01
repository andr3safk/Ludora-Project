import type { Metadata } from "next"
import { ChartLineIcon } from "@hugeicons/core-free-icons"
import { EmptyState } from "@/components/ui/empty-state"

export const metadata: Metadata = {
  title: "Estadísticas",
}

export default function StatsPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
          Estadísticas
        </h1>
        <p className="text-muted-foreground">
          Un vistazo a tus hábitos de juego.
        </p>
      </header>

      <EmptyState
        icon={ChartLineIcon}
        title="Aún no hay estadísticas"
        description="Cuando tengas entradas en tu diario, aquí verás tus gráficas y tu resumen del año."
      />
    </div>
  )
}
