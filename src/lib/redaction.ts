const SENSITIVE_TERMS = [
  "password",
  "passwd",
  "pwd",
  "token",
  "email",
  "authorization",
  "cookie",
  "secret",
  "apikey",
  "databaseurl",
  "rawgapikey",
  "sentryauthtoken",
  "privatekey",
  "accesskey",
  "credential",
  "session",
  "jwt",
  "bearer",
] as const

const REDACTED = "[REDACTED]"
const CIRCULAR = "[Circular]"

/**
 * Normaliza el nombre de una clave para detectar variantes como
 * `Authorization`, `api_key`, `apiKey` o `API-KEY`.
 */
export function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, "")

  return SENSITIVE_TERMS.some((term) => normalized.includes(term))
}

/**
 * Redacta de forma recursiva los valores de claves sensibles.
 *
 * Sustituye referencias circulares por `"[Circular]"` para que el resultado
 * siempre se pueda serializar. No modifica el objeto original: devuelve una
 * copia segura para logs o eventos.
 */
export function redactSensitiveValue(
  value: unknown,
  ancestors: WeakSet<object> = new WeakSet(),
): unknown {
  if (value === null || typeof value !== "object") {
    return value
  }

  if (value instanceof Date) {
    return value.toISOString()
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
    }
  }

  if (ancestors.has(value)) {
    return CIRCULAR
  }

  ancestors.add(value)

  if (Array.isArray(value)) {
    const result = value.map((item) => redactSensitiveValue(item, ancestors))
    ancestors.delete(value)
    return result
  }

  if (value instanceof Map) {
    const result = Object.fromEntries(
      Array.from(value.entries(), ([key, item]) => [
        String(key),
        redactSensitiveValue(item, ancestors),
      ]),
    )
    ancestors.delete(value)
    return result
  }

  if (value instanceof Set) {
    const result = Array.from(value, (item) =>
      redactSensitiveValue(item, ancestors),
    )
    ancestors.delete(value)
    return result
  }

  const result: Record<string, unknown> = {}

  for (const [key, item] of Object.entries(value)) {
    result[key] = isSensitiveKey(key)
      ? REDACTED
      : redactSensitiveValue(item, ancestors)
  }

  ancestors.delete(value)
  return result
}
