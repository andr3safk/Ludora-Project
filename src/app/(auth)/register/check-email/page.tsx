import type { Metadata } from "next"
import Link from "next/link"
import { cookies } from "next/headers"
import { Suspense } from "react"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  PENDING_EMAIL_COOKIE,
  RESEND_AT_COOKIE,
  RESEND_COOLDOWN_SECONDS,
} from "@/features/auth/cookies"
import { maskEmail } from "@/features/auth/email"
import { NEUTRAL_SIGNUP_MESSAGE } from "@/features/auth/errors"
import { ResendForm } from "./resend-form"

export const metadata: Metadata = {
  title: "Revisa tu correo",
}

function CheckEmailFallback() {
  return (
    <Card aria-hidden="true">
      <CardHeader>
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </CardContent>
    </Card>
  )
}

function getInitialCooldown(resendAtValue: string | undefined): number {
  const sentAt = Number(resendAtValue)

  if (!Number.isFinite(sentAt) || sentAt <= 0) {
    return 0
  }

  const remainingSeconds = Math.ceil(
    (sentAt + RESEND_COOLDOWN_SECONDS * 1000 - Date.now()) / 1000,
  )

  return Math.min(
    RESEND_COOLDOWN_SECONDS,
    Math.max(0, remainingSeconds),
  )
}

async function CheckEmailContent() {
  const cookieStore = await cookies()
  const email = cookieStore.get(PENDING_EMAIL_COOKIE)?.value
  const initialCooldown = getInitialCooldown(
    cookieStore.get(RESEND_AT_COOKIE)?.value,
  )

  if (!email) {
    return (
      <Card>
        <CardHeader>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            No hay un registro pendiente
          </h1>
          <p className="text-sm text-muted-foreground">
            No encontramos un correo pendiente de verificación. Vuelve a
            registrarte para recibir un enlace nuevo.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Link
            href="/register"
            className={buttonVariants({ size: "lg", className: "h-11 w-full" })}
          >
            Volver al registro
          </Link>
          <p className="text-center text-sm text-muted-foreground">
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center font-medium text-link underline-offset-4 hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Revisa tu correo
        </h1>
        <p className="text-sm text-muted-foreground">
          {NEUTRAL_SIGNUP_MESSAGE}
        </p>
        <p className="text-sm text-muted-foreground">
          Te enviamos el enlace a{" "}
          <span className="font-medium text-foreground">
            {maskEmail(email)}
          </span>
          .
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <ResendForm initialCooldown={initialCooldown} />

        <div className="space-y-2 text-center text-sm text-muted-foreground">
          <p>
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center font-medium text-link underline-offset-4 hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
          <p>
            ¿Usaste otro correo?{" "}
            <Link
              href="/register"
              className="inline-flex min-h-11 items-center font-medium text-link underline-offset-4 hover:underline"
            >
              Vuelve al registro
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

export default function CheckEmailPage() {
  return (
    <Suspense fallback={<CheckEmailFallback />}>
      <CheckEmailContent />
    </Suspense>
  )
}
