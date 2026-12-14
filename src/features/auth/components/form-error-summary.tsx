type FormErrorSummaryProps = {
  formError?: string
  messages: string[]
  title?: string
}

/**
 * Resumen accesible de errores de formulario. Agrupa el mensaje general y los
 * mensajes por campo en un único bloque `role="alert"` al inicio del
 * formulario, para que los lectores de pantalla lo anuncien una sola vez.
 */
export function FormErrorSummary({
  formError,
  messages,
  title = "Revisa los datos del formulario.",
}: FormErrorSummaryProps) {
  if (!formError && messages.length === 0) {
    return null
  }

  return (
    <div
      role="alert"
      className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm"
    >
      <p className="font-medium text-destructive">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-destructive">
        {formError ? <li>{formError}</li> : null}
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  )
}
