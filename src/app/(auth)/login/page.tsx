import type { Metadata } from "next"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"

export const metadata: Metadata = {
  title: "Iniciar sesión",
}

/**
 * TODO(LP-2.2): reemplazar este marcador por el formulario real de inicio de
 * sesión. La historia de autenticación básica (2.2) es la responsable de esta
 * pantalla; hasta entonces existe para que el enlace del registro no dé 404.
 */
export default function LoginPage() {
  return (
    <>
      <h1 className="sr-only">Iniciar sesión</h1>
      <EmptyState
        title="El inicio de sesión llega pronto"
        description="Estamos terminando esta pantalla. Mientras tanto, puedes crear tu cuenta y empezar tu diario."
        action={
          <Link
            href="/register"
            className={buttonVariants({ size: "lg", className: "h-11" })}
          >
            Crear cuenta
          </Link>
        }
        className="border-solid"
      />
    </>
  )
}
