import type { Metadata } from "next"
import { UserCircleIcon } from "@hugeicons/core-free-icons"
import { EmptyState } from "@/components/ui/empty-state"

export const metadata: Metadata = {
  title: "Perfil",
}

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
          Perfil
        </h1>
        <p className="text-muted-foreground">
          Tu identidad en Ludora y tus preferencias.
        </p>
      </header>

      <EmptyState
        icon={UserCircleIcon}
        title="Tu perfil te espera"
        description="Inicia sesión para personalizar tu perfil y compartir tu diario con otros jugadores."
      />
    </div>
  )
}
