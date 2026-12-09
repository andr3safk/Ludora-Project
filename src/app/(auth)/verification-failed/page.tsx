import type { Metadata } from "next"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "No pudimos verificar tu correo",
}

export default function VerificationFailedPage() {
  return (
    <Card>
      <CardHeader>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          No pudimos verificar tu correo
        </h1>
        <p className="text-sm text-muted-foreground">
          El enlace no es válido o ya expiró. Si ya verificaste tu correo,
          inicia sesión
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Si abriste el enlace en otro navegador o dispositivo, la sesión no se
          creó en este. Vuelve a iniciar sesión o solicita un enlace nuevo
          desde el registro.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/login"
            className={buttonVariants({ size: "lg", className: "h-11" })}
          >
            Iniciar sesión
          </Link>
          <Link
            href="/register"
            className={buttonVariants({ variant: "outline", size: "lg", className: "h-11" })}
          >
            Crear cuenta de nuevo
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
