import type { Metadata } from "next"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { RegisterForm } from "./register-form"

export const metadata: Metadata = {
  title: "Crear cuenta",
}

export default function RegisterPage() {
  return (
    <Card>
      <CardHeader>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Crea tu cuenta
        </h1>
        <p className="text-sm text-muted-foreground">
          Empieza tu diario de videojuegos. Podrás calificar, reseñar y ver tus
          estadísticas del año.
        </p>
      </CardHeader>
      <CardContent>
        <RegisterForm />
      </CardContent>
    </Card>
  )
}
