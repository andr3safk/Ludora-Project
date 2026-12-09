"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { resendAction } from "@/features/auth/actions"
import { initialResendState } from "@/features/auth/types"

type ResendFormProps = {
  initialCooldown: number
}

export function ResendForm({ initialCooldown }: ResendFormProps) {
  const [state, formAction, pending] = useActionState(
    resendAction,
    initialResendState,
  )
  const [cooldown, setCooldown] = useState(initialCooldown)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    setCooldown(state.cooldown)
  }, [state])

  useEffect(() => {
    if (cooldown <= 0) {
      return
    }

    const timer = window.setTimeout(() => {
      setCooldown((current) => Math.max(0, current - 1))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [cooldown])

  const disabled = pending || cooldown > 0

  return (
    <form action={formAction} className="space-y-3">
      <Button
        type="submit"
        size="lg"
        variant="outline"
        className="h-11 w-full"
        disabled={disabled}
      >
        {pending
          ? "Reenviando…"
          : cooldown > 0
            ? `Reenviar correo en ${cooldown} s`
            : "Reenviar correo"}
      </Button>

      <p
        aria-live="polite"
        className="min-h-5 text-center text-sm text-muted-foreground"
      >
        {state.message}
      </p>

      {state.formError ? (
        <p role="alert" className="text-center text-sm text-destructive">
          {state.formError}
        </p>
      ) : null}
    </form>
  )
}
