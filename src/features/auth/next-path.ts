const FALLBACK_ORIGIN = "https://ludora.invalid";

function hasControlCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;

    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }

  return false;
}

/**
 * Valida el destino después de confirmar el correo o iniciar sesión.
 *
 * Solo acepta rutas internas. Rechaza rutas protocol-relative (`//evil.com`),
 * esquemas externos, barras invertidas (incluidas las codificadas como `%5c`)
 * y caracteres de control que algunos parsers normalizan de forma peligrosa.
 */
export function safeNextPath(
  value: string | null | undefined,
  fallback = "/diary",
): string {
  if (!value) {
    return fallback;
  }

  const candidate = value.trim();

  if (!candidate.startsWith("/")) {
    return fallback;
  }

  if (
    candidate.startsWith("//") ||
    candidate.includes("\\") ||
    /%5c/i.test(candidate) ||
    /\s/.test(candidate) ||
    hasControlCharacters(candidate)
  ) {
    return fallback;
  }

  try {
    const url = new URL(candidate, FALLBACK_ORIGIN);

    if (url.origin !== FALLBACK_ORIGIN) {
      return fallback;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
