/**
 * Mensajes neutros compartidos por la acción de registro y las pantallas de
 * verificación. No revelan si un correo existe.
 */
export const NEUTRAL_SIGNUP_MESSAGE =
  "Revisa tu correo. Si la dirección es válida, te enviamos un enlace para verificar tu cuenta";

export const RESEND_NEUTRAL_MESSAGE =
  "Si la dirección es válida, te enviamos un nuevo enlace de verificación.";

export type SignUpErrorKind =
  | "password"
  | "rate-limit"
  | "username"
  | "email"
  | "email-exists"
  | "email-send"
  | "generic";

export type SignUpErrorResult = {
  kind: SignUpErrorKind;
  message: string;
};

type ErrorDetails = {
  code: string;
  message: string;
  status?: number;
};

function readErrorDetails(error: unknown): ErrorDetails {
  if (typeof error !== "object" || error === null) {
    return { code: "", message: "" };
  }

  const record = error as Record<string, unknown>;

  return {
    code: typeof record.code === "string" ? record.code.toLowerCase() : "",
    message:
      typeof record.message === "string" ? record.message.toLowerCase() : "",
    status: typeof record.status === "number" ? record.status : undefined,
  };
}

function includesAny(value: string, terms: readonly string[]): boolean {
  return terms.some((term) => value.includes(term));
}

/**
 * Traduce los errores de `supabase.auth.signUp` a mensajes de interfaz.
 *
 * La detección usa el código estable cuando existe y, como respaldo, el texto
 * del error de Supabase. Nunca devuelve el mensaje técnico original.
 */
export function mapSignUpError(error: unknown): SignUpErrorResult {
  const { code, message, status } = readErrorDetails(error);

  if (
    code === "weak_password" ||
    includesAny(message, ["password should be", "weak password"])
  ) {
    return {
      kind: "password",
      message: "La contraseña no cumple la política de seguridad.",
    };
  }

  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    status === 429 ||
    includesAny(message, [
      "for security purposes",
      "rate limit",
      "too many requests",
    ])
  ) {
    return {
      kind: "rate-limit",
      message: "Demasiados intentos, espera unos minutos.",
    };
  }

  if (
    code === "unexpected_failure" &&
    includesAny(message, [
      "duplicate key",
      "profiles_username",
      "database error saving new user",
    ])
  ) {
    return {
      kind: "username",
      message:
        "No pudimos crear la cuenta; prueba con otro nombre de usuario.",
    };
  }

  if (
    includesAny(message, [
      "duplicate key",
      "profiles_username",
      "database error saving new user",
    ])
  ) {
    return {
      kind: "username",
      message:
        "No pudimos crear la cuenta; prueba con otro nombre de usuario.",
    };
  }

  if (
    code === "email_address_invalid" ||
    includesAny(message, [
      "unable to validate email address",
      "invalid email",
      "email address is invalid",
    ])
  ) {
    return {
      kind: "email",
      message: "El correo electrónico no es válido.",
    };
  }

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    includesAny(message, ["already registered", "already been registered"])
  ) {
    return {
      kind: "email-exists",
      message: NEUTRAL_SIGNUP_MESSAGE,
    };
  }

  if (
    code === "email_send_failed" ||
    includesAny(message, ["error sending confirmation email"])
  ) {
    return {
      kind: "email-send",
      message:
        "No pudimos enviar el correo de verificación; inténtalo en unos minutos.",
    };
  }

  return {
    kind: "generic",
    message: "No pudimos crear la cuenta. Inténtalo de nuevo.",
  };
}
