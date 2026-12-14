"use client"

import { useState, type Ref } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type PasswordFieldProps = {
  id: string
  name: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  inputRef?: Ref<HTMLInputElement>
  onBlur?: () => void
  help?: string
  error?: string
}

/**
 * Campo de contraseña con botón para mostrar u ocultar el valor.
 *
 * La etiqueta, la ayuda y el error se enlazan con el input mediante `id`, de
 * modo que cada formulario puede usar el identificador que necesite.
 */
export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  autoComplete,
  inputRef,
  onBlur,
  help,
  error,
}: PasswordFieldProps) {
  const [showPassword, setShowPassword] = useState(false)

  const helpId = `${id}-help`
  const errorId = `${id}-error`
  const describedBy = [help ? helpId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ")

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          ref={inputRef}
          id={id}
          name={name}
          type={showPassword ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          className="h-11 pr-20 text-base md:text-base"
        />
        <button
          type="button"
          onClick={() => setShowPassword((current) => !current)}
          aria-pressed={showPassword}
          aria-controls={id}
          aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute inset-y-0 right-0 flex min-h-11 items-center rounded-r-4xl px-3 text-sm font-medium text-link outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          {showPassword ? "Ocultar" : "Mostrar"}
        </button>
      </div>
      {help ? (
        <p id={helpId} className="text-sm text-muted-foreground">
          {help}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
