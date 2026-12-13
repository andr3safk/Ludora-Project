"use client"

import Link from "next/link"
import { useActionState, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { registerAction } from "@/features/auth/actions"
import { FormErrorSummary } from "@/features/auth/components/form-error-summary"
import { PasswordField } from "@/features/auth/components/password-field"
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

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending}
      className="space-y-5"
    >
      <FormErrorSummary
        formError={state.formError}
        messages={errorMessages}
      />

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

      <PasswordField
        id="password"
        name="password"
        label="Contraseña"
        inputRef={passwordRef}
        value={values.password}
        onChange={(value) => updateValue("password", value)}
        onBlur={() => validateField("password")}
        autoComplete="new-password"
        help="De 8 a 72 caracteres. No puede ser igual a tu correo ni a tu nombre de usuario."
        error={fieldErrors.password}
      />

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
