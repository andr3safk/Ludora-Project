"use client"

import { useFormStatus } from "react-dom"
import { logoutAction } from "@/features/auth/actions"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function LogoutSubmitButton() {
  const { pending } = useFormStatus()

  return (
    <Button
      type="submit"
      variant="outline"
      size="lg"
      className="h-11 w-full"
      disabled={pending}
    >
      {pending ? "Cerrando sesión…" : "Cerrar sesión"}
    </Button>
  )
}

type LogoutButtonProps = {
  className?: string
}

/**
 * Botón de cierre de sesión reutilizable. Envuelve la server action en un
 * formulario para que funcione incluso sin JavaScript y muestra el estado
 * pendiente mientras la acción está en curso.
 */
export function LogoutButton({ className }: LogoutButtonProps) {
  return (
    <form action={logoutAction} className={cn("w-full", className)}>
      <LogoutSubmitButton />
    </form>
  )
}
