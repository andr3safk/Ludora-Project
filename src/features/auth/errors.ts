/**
 * Mensajes neutros compartidos por la acción de registro y las pantallas de
 * verificación. No revelan si un correo existe.
 */
export const NEUTRAL_SIGNUP_MESSAGE =
  "Revisa tu correo. Si la dirección es válida, te enviamos un enlace para verificar tu cuenta";

export const RESEND_NEUTRAL_MESSAGE =
  "Si la dirección es válida, te enviamos un nuevo enlace de verificación.";

export const INVALID_CREDENTIALS_MESSAGE = "Correo o contraseña incorrectos";

export const EMAIL_NOT_CONFIRMED_MESSAGE = "Tu correo aún no está verificado";

export const RATE_LIMIT_MESSAGE = "Demasiados intentos, espera unos minutos.";

export const GENERIC_SIGN_IN_MESSAGE =
  "No pudimos iniciar sesión. Inténtalo de nuevo.";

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

export type SignInErrorKind =
  | "invalid-credentials"
  | "email-not-confirmed"
  | "rate-limit"
  | "generic";

export type SignInErrorResult = {
  kind: SignInErrorKind;
  message: string;
};

/**
 * Traduce los errores de `supabase.auth.signInWithPassword` a mensajes de
 * interfaz.
 *
 * `invalid_credentials`, `user_banned` y `user_not_found` comparten el mismo
 * mensaje genérico para no revelar si el correo existe o está bloqueado.
 * `email_not_confirmed` solo aparece con la contraseña correcta, así que se
 * puede mostrar un mensaje específico sin filtrar cuentas.
 */
export function mapSignInError(error: unknown): SignInErrorResult {
  const { code, message, status } = readErrorDetails(error);

  if (
    code === "email_not_confirmed" ||
    includesAny(message, [
      "email not confirmed",
      "email not verified",
      "email address not confirmed",
      "email address not verified",
    ])
  ) {
    return {
      kind: "email-not-confirmed",
      message: EMAIL_NOT_CONFIRMED_MESSAGE,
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
      message: RATE_LIMIT_MESSAGE,
    };
  }

  if (
    code === "invalid_credentials" ||
    code === "user_banned" ||
    code === "user_not_found" ||
    includesAny(message, [
      "invalid login credentials",
      "invalid credentials",
      "user not found",
    ])
  ) {
    return {
      kind: "invalid-credentials",
      message: INVALID_CREDENTIALS_MESSAGE,
    };
  }

  return {
    kind: "generic",
    message: GENERIC_SIGN_IN_MESSAGE,
  };
}
