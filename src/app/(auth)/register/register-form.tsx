"use client"

import Link from "next/link"
import { useActionState, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { registerAction } from "@/features/auth/actions"
import { fieldErrorsFromZod, registerSchema } from "@/features/auth/schemas"
import {
  initialRegisterState,
  type RegisterField,
  type RegisterFieldErrors,
  type RegisterState,
} from "@/features/auth/types"

type FormValues = {
  email: string
  username: string
  password: string
}

const FIELD_ORDER: RegisterField[] = ["email", "username", "password"]

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    registerAction,
    initialRegisterState,
  )
  const [values, setValues] = useState<FormValues>({
    email: initialRegisterState.values.email,
    username: initialRegisterState.values.username,
    password: "",
  })
  const [clientErrors, setClientErrors] = useState<RegisterFieldErrors>({})
  const [dismissedServerErrors, setDismissedServerErrors] = useState<{
    state: RegisterState
    fields: Partial<Record<RegisterField, boolean>>
  } | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const emailRef = useRef<HTMLInputElement>(null)
  const usernameRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const dismissedFields =
    dismissedServerErrors?.state === state
      ? dismissedServerErrors.fields
      : {}

  const fieldErrors: RegisterFieldErrors = {
    email:
      clientErrors.email ??
      (dismissedFields.email ? undefined : state.fieldErrors.email),
    username:
      clientErrors.username ??
      (dismissedFields.username ? undefined : state.fieldErrors.username),
    password:
      clientErrors.password ??
      (dismissedFields.password ? undefined : state.fieldErrors.password),
  }

  useEffect(() => {
    if (fieldErrors.email) {
      emailRef.current?.focus()
      return
    }

    if (fieldErrors.username) {
      usernameRef.current?.focus()
      return
    }

    if (fieldErrors.password) {
      passwordRef.current?.focus()
    }
  }, [fieldErrors.email, fieldErrors.username, fieldErrors.password])

  function updateValue(field: RegisterField, value: string) {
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

  function validateField(field: RegisterField) {
    const result = registerSchema.safeParse(values)

    if (result.success) {
      setClientErrors((current) => ({ ...current, [field]: undefined }))
      return
    }

    const errors = fieldErrorsFromZod(result.error)
    setClientErrors((current) => ({ ...current, [field]: errors[field] }))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const result = registerSchema.safeParse(values)

    if (result.success) {
      setClientErrors({})
      return
    }

    // Evita llamar a la acción con datos que ya sabemos inválidos.
    event.preventDefault()
    setClientErrors(fieldErrorsFromZod(result.error))
  }

  const errorMessages = FIELD_ORDER.map((field) => fieldErrors[field]).filter(
    (message): message is string => Boolean(message),
  )
  const hasErrors = Boolean(state.formError) || errorMessages.length > 0

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending}
      className="space-y-5"
    >
      {hasErrors ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm"
        >
          <p className="font-medium text-destructive">
            Revisa los datos del formulario.
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-destructive">
            {state.formError ? <li>{state.formError}</li> : null}
            {errorMessages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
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
          Lo usaremos para verificar tu cuenta.
        </p>
        {fieldErrors.email ? (
          <p id="email-error" className="text-sm text-destructive">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="username">Nombre de usuario</Label>
        <Input
          ref={usernameRef}
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={values.username}
          onChange={(event) => updateValue("username", event.target.value)}
          onBlur={() => validateField("username")}
          aria-invalid={Boolean(fieldErrors.username)}
          aria-describedby={
            fieldErrors.username
              ? "username-help username-error"
              : "username-help"
          }
          className="h-11 text-base md:text-base"
        />
        <p id="username-help" className="text-sm text-muted-foreground">
          De 3 a 20 caracteres: letras minúsculas, números y guiones bajos.
        </p>
        {fieldErrors.username ? (
          <p id="username-error" className="text-sm text-destructive">
            {fieldErrors.username}
          </p>
        ) : null}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="password">Contraseña</Label>
        <div className="relative">
          <Input
            ref={passwordRef}
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={values.password}
            onChange={(event) => updateValue("password", event.target.value)}
            onBlur={() => validateField("password")}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password
                ? "password-help password-error"
                : "password-help"
            }
            className="h-11 pr-20 text-base md:text-base"
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-pressed={showPassword}
            aria-controls="password"
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute inset-y-0 right-0 flex min-h-11 items-center rounded-r-4xl px-3 text-sm font-medium text-link outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            {showPassword ? "Ocultar" : "Mostrar"}
          </button>
        </div>
        <p id="password-help" className="text-sm text-muted-foreground">
          De 8 a 72 caracteres. No puede ser igual a tu correo ni a tu nombre
          de usuario.
        </p>
        {fieldErrors.password ? (
          <p id="password-error" className="text-sm text-destructive">
            {fieldErrors.password}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        size="lg"
        className="h-11 w-full"
        disabled={pending}
      >
        {pending ? "Creando cuenta…" : "Crear cuenta"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-medium text-link underline-offset-4 hover:underline"
        >
          Inicia sesión
        </Link>
      </p>
    </form>
  )
}
