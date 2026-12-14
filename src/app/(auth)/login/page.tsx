import type { Metadata } from "next"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { safeNextPath } from "@/features/auth/next-path"
import { LoginForm } from "./login-form"

export const metadata: Metadata = {
  title: "Iniciar sesión",
}

// `cacheComponents` exige un opt-out explícito para las rutas que leen datos
// sin caché y bloquean el render. El formulario necesita el `next` de cada
// petición, así que la página no se puede prerenderizar.
export const instant = false

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams
  const rawNext = typeof params.next === "string" ? params.next : null
  // Si el destino no es una ruta interna válida, `safeNextPath` devuelve el
  // fallback vacío: se ignora el parámetro y no se muestra el aviso.
  const validNext = safeNextPath(rawNext, "")
  const next = validNext || "/diary"
  const showContinue = validNext.length > 0

  return (
    <Card>
      <CardHeader>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Inicia sesión
        </h1>
        {showContinue ? (
          <p className="text-sm font-medium text-foreground">
            Inicia sesión para continuar
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Accede para ver tu diario, tus estadísticas y tu perfil.
          </p>
        )}
      </CardHeader>
      <CardContent>
        <LoginForm next={next} showContinue={showContinue} />
      </CardContent>
    </Card>
  )
}
