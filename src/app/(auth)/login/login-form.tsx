"use client"

import Link from "next/link"
import { useActionState, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loginAction } from "@/features/auth/actions"
import { FormErrorSummary } from "@/features/auth/components/form-error-summary"
import { PasswordField } from "@/features/auth/components/password-field"
import {
  loginFieldErrorsFromZod,
  loginSchema,
} from "@/features/auth/schemas"
import {
  initialLoginState,
  type LoginField,
  type LoginFieldErrors,
  type LoginState,
} from "@/features/auth/types"

type LoginFormProps = {
  next: string
  showContinue: boolean
}

type FormValues = {
  email: string
  password: string
}

const FIELD_ORDER: LoginField[] = ["email", "password"]

export function LoginForm({ next, showContinue }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialLoginState,
  )
  const [values, setValues] = useState<FormValues>({
    email: initialLoginState.values.email,
    password: "",
  })
  const [clientErrors, setClientErrors] = useState<LoginFieldErrors>({})
  const [dismissedServerErrors, setDismissedServerErrors] = useState<{
    state: LoginState
    fields: Partial<Record<LoginField, boolean>>
  } | null>(null)

  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const dismissedFields =
    dismissedServerErrors?.state === state
      ? dismissedServerErrors.fields
      : {}

  const fieldErrors: LoginFieldErrors = {
    email:
      clientErrors.email ??
      (dismissedFields.email ? undefined : state.fieldErrors.email),
    password:
      clientErrors.password ??
      (dismissedFields.password ? undefined : state.fieldErrors.password),
  }

  useEffect(() => {
    if (fieldErrors.email) {
      emailRef.current?.focus()
      return
    }

    if (fieldErrors.password) {
      passwordRef.current?.focus()
    }
  }, [fieldErrors.email, fieldErrors.password])

  function updateValue(field: LoginField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setClientErrors((current) => ({ ...current, [field]: undefined }))
    setDismissedServerErrors((current) => ({
      state,
      fields: {
        ...(current?.state === state ? current.fields : {}),
        [field]: true,
      },
    }))
  }

  function validateField(field: LoginField) {
    const result = loginSchema.safeParse(values)

    if (result.success) {
      setClientErrors((current) => ({ ...current, [field]: undefined }))
      return
    }

    const errors = loginFieldErrorsFromZod(result.error)
    setClientErrors((current) => ({ ...current, [field]: errors[field] }))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const result = loginSchema.safeParse(values)

    if (result.success) {
      setClientErrors({})
      return
    }

    // Evita llamar a la acción con datos que ya sabemos inválidos.
    event.preventDefault()
    setClientErrors(loginFieldErrorsFromZod(result.error))
  }

  const errorMessages = FIELD_ORDER.map((field) => fieldErrors[field]).filter(
    (message): message is string => Boolean(message),
  )
  const registerHref = showContinue
    ? `/register?next=${encodeURIComponent(next)}`
    : "/register"

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending}
      className="space-y-5"
    >
      <input type="hidden" name="next" value={next} />

      <FormErrorSummary
        formError={state.formError}
        messages={errorMessages}
      />

      {state.emailNotConfirmed ? (
        <p className="text-sm">
          <Link
            href="/register/check-email"
            className="inline-flex min-h-11 items-center font-medium text-link underline-offset-4 hover:underline"
          >
            Reenviar correo de verificación
          </Link>
        </p>
      ) : null}

      <div className="grid gap-2">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input
          ref={emailRef}
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={values.email}
          onChange={(event) => updateValue("email", event.target.value)}
          onBlur={() => validateField("email")}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={
            fieldErrors.email ? "email-help email-error" : "email-help"
          }
          className="h-11 text-base md:text-base"
        />
        <p id="email-help" className="text-sm text-muted-foreground">
          El correo con el que te registraste.
        </p>
        {fieldErrors.email ? (
          <p id="email-error" className="text-sm text-destructive">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <PasswordField
        id="password"
        name="password"
        label="Contraseña"
        inputRef={passwordRef}
        value={values.password}
        onChange={(value) => updateValue("password", value)}
        onBlur={() => validateField("password")}
        autoComplete="current-password"
        help="Máximo 72 caracteres."
        error={fieldErrors.password}
      />

      <Button
        type="submit"
        size="lg"
        className="h-11 w-full"
        disabled={pending}
      >
        {pending ? "Iniciando sesión…" : "Iniciar sesión"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        ¿No tienes cuenta?{" "}
        <Link
          href={registerHref}
          className="inline-flex min-h-11 items-center font-medium text-link underline-offset-4 hover:underline"
        >
          Regístrate
        </Link>
      </p>
    </form>
  )
}
