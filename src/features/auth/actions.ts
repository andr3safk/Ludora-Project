"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getDb } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";

import {
  PENDING_EMAIL_COOKIE,
  PENDING_EMAIL_MAX_AGE,
  RESEND_AT_COOKIE,
  RESEND_COOLDOWN_SECONDS,
} from "./cookies";
import {
  mapSignInError,
  mapSignUpError,
  GENERIC_SIGN_IN_MESSAGE,
  RESEND_NEUTRAL_MESSAGE,
  type SignUpErrorResult,
} from "./errors";
import { safeNextPath } from "./next-path";
import { getRequestOrigin } from "./origin";
import {
  fieldErrorsFromZod,
  loginFieldErrorsFromZod,
  loginSchema,
  registerSchema,
} from "./schemas";
import type {
  LoginState,
  LoginValues,
  RegisterState,
  RegisterValues,
  ResendState,
} from "./types";

function readFormValue(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === "string" ? value : "";
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
    secure: process.env.NODE_ENV === "production",
  };
}

type CookieStore = Awaited<ReturnType<typeof cookies>>;

function clearCookie(cookieStore: CookieStore, name: string): void {
  cookieStore.set(name, "", cookieOptions(0));
}

function logUnexpectedError(stage: string): void {
  logger.error(
    "Error inesperado en la autenticación",
    new Error("Error inesperado en la autenticación"),
    { stage },
  );
}

function logSignInUnexpectedError(): void {
  logger.error(
    "Error inesperado al iniciar sesión",
    new Error("Error inesperado al iniciar sesión"),
    { stage: "sign-in" },
  );
}

function genericFormError(values: RegisterValues): RegisterState {
  return {
    ok: false,
    fieldErrors: {},
    formError: "No pudimos crear la cuenta. Inténtalo de nuevo.",
    values,
  };
}

function registerFailureState(
  result: SignUpErrorResult,
  values: RegisterValues,
): RegisterState {
  switch (result.kind) {
    case "password":
      return {
        ok: false,
        fieldErrors: { password: result.message },
        values,
      };
    case "username":
      return {
        ok: false,
        fieldErrors: { username: result.message },
        values,
      };
    case "email":
      return {
        ok: false,
        fieldErrors: { email: result.message },
        values,
      };
    default:
      return {
        ok: false,
        fieldErrors: {},
        formError: result.message,
        values,
      };
  }
}

async function completeRegistration(email: string): Promise<RegisterState> {
  const cookieStore = await cookies();

  cookieStore.set(
    PENDING_EMAIL_COOKIE,
    email,
    cookieOptions(PENDING_EMAIL_MAX_AGE),
  );

  redirect("/register/check-email");
}

export async function loginAction(
  prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  void prevState;

  const values: LoginValues = {
    email: readFormValue(formData, "email"),
  };
  const next = safeNextPath(readFormValue(formData, "next"), "/diary");

  const parsed = loginSchema.safeParse({
    ...values,
    password: readFormValue(formData, "password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: loginFieldErrorsFromZod(parsed.error),
      values,
    };
  }

  const { email, password } = parsed.data;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      const mapped = mapSignInError(error);

      switch (mapped.kind) {
        case "invalid-credentials":
          logger.warn("Intento de inicio de sesión rechazado", {
            stage: "sign-in",
            reason: "invalid-credentials",
          });

          return {
            ok: false,
            fieldErrors: {},
            formError: mapped.message,
            values,
          };
        case "rate-limit":
          logger.warn("Límite de intentos de inicio de sesión alcanzado", {
            stage: "sign-in",
            reason: "rate-limit",
          });

          return {
            ok: false,
            fieldErrors: {},
            formError: mapped.message,
            values,
          };
        case "email-not-confirmed": {
          // El guardado del correo pendiente es una comodidad para la pantalla
          // de reenvío: si falla, el usuario igual debe ver el mensaje
          // específico en vez del error genérico.
          try {
            const cookieStore = await cookies();

            cookieStore.set(
              PENDING_EMAIL_COOKIE,
              email,
              cookieOptions(PENDING_EMAIL_MAX_AGE),
            );
          } catch {
            logger.warn(
              "No se pudo guardar el correo pendiente de verificación",
              { stage: "sign-in" },
            );
          }

          return {
            ok: false,
            fieldErrors: {},
            formError: mapped.message,
            values,
            emailNotConfirmed: true,
          };
        }
        default:
          logSignInUnexpectedError();

          return {
            ok: false,
            fieldErrors: {},
            formError: GENERIC_SIGN_IN_MESSAGE,
            values,
          };
      }
    }
  } catch {
    logSignInUnexpectedError();

    return {
      ok: false,
      fieldErrors: {},
      formError: GENERIC_SIGN_IN_MESSAGE,
      values,
    };
  }

  try {
    const cookieStore = await cookies();

    clearCookie(cookieStore, PENDING_EMAIL_COOKIE);
    clearCookie(cookieStore, RESEND_AT_COOKIE);
  } catch {
    logger.warn("No se pudieron limpiar las cookies de verificación", {
      stage: "sign-in",
    });
  }

  // `redirect` lanza una excepción interna de Next; queda fuera del try/catch
  // para que no se confunda con un fallo del inicio de sesión.
  redirect(next);
}

/**
 * Cierra la sesión local y borra las cookies de Supabase aunque la revocación
 * remota falle. Un access token ya emitido sigue siendo válido hasta expirar;
 * esto solo impide que el navegador lo reutilice.
 */
export async function logoutAction(): Promise<void> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });

    if (error) {
      logger.warn("No se pudo revocar la sesión de Supabase", {
        stage: "sign-out",
      });
    }
  } catch {
    logger.warn("No se pudo revocar la sesión de Supabase", {
      stage: "sign-out",
    });
  }

  try {
    const cookieStore = await cookies();

    for (const cookie of cookieStore.getAll()) {
      if (
        cookie.name.startsWith("sb-") &&
        cookie.name.includes("-auth-token")
      ) {
        clearCookie(cookieStore, cookie.name);
      }
    }

    clearCookie(cookieStore, PENDING_EMAIL_COOKIE);
    clearCookie(cookieStore, RESEND_AT_COOKIE);
  } catch {
    logger.warn("No se pudieron limpiar las cookies de sesión", {
      stage: "sign-out",
    });
  }

  redirect("/login");
}

export async function registerAction(
  prevState: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  void prevState;

  const values: RegisterValues = {
    email: readFormValue(formData, "email"),
    username: readFormValue(formData, "username"),
  };

  const parsed = registerSchema.safeParse({
    ...values,
    password: readFormValue(formData, "password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: fieldErrorsFromZod(parsed.error),
      values,
    };
  }

  const { email, username, password } = parsed.data;

  try {
    const existingProfiles = await getDb()
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.username, username))
      .limit(1);

    if (existingProfiles.length > 0) {
      return {
        ok: false,
        fieldErrors: { username: "Ese nombre de usuario ya está en uso" },
        values,
      };
    }
  } catch {
    logUnexpectedError("username-check");
    return genericFormError(values);
  }

  try {
    const origin = await getRequestOrigin();
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
        emailRedirectTo: `${origin}/auth/confirm`,
      },
    });

    if (error) {
      const mapped = mapSignUpError(error);

      if (mapped.kind !== "email-exists") {
        return registerFailureState(mapped, values);
      }
    } else if (data.user?.identities?.length === 0) {
      // Supabase devuelve un usuario sin identidades para un correo que ya
      // existe cuando la confirmación está activada. Se trata como éxito.
    }
  } catch {
    logUnexpectedError("sign-up");
    return genericFormError(values);
  }

  // `completeRegistration` redirige y, por tanto, lanza una excepción especial
  // de Next. Se llama fuera del try para que el catch no la convierta en error.
  return completeRegistration(email);
}

export async function resendAction(
  prevState: ResendState,
  formData: FormData,
): Promise<ResendState> {
  void prevState;
  void formData;

  const cookieStore = await cookies();
  const email = cookieStore.get(PENDING_EMAIL_COOKIE)?.value;

  if (!email) {
    return {
      ok: false,
      message: "",
      cooldown: 0,
      formError: "Vuelve a registrarte para solicitar otro correo.",
    };
  }

  const lastSentAt = Number(cookieStore.get(RESEND_AT_COOKIE)?.value);
  const now = Date.now();

  if (Number.isFinite(lastSentAt) && lastSentAt > 0) {
    const remainingSeconds = Math.ceil(
      (lastSentAt + RESEND_COOLDOWN_SECONDS * 1000 - now) / 1000,
    );

    if (remainingSeconds > 0) {
      return {
        ok: true,
        message: RESEND_NEUTRAL_MESSAGE,
        cooldown: Math.min(remainingSeconds, RESEND_COOLDOWN_SECONDS),
      };
    }
  }

  try {
    const origin = await getRequestOrigin();
    const supabase = await createClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${origin}/auth/confirm` },
    });

    // El resultado real no se expone: exista o no la dirección, la UI recibe
    // el mismo mensaje. Solo registramos fallos técnicos desconocidos.
    if (error && mapSignUpError(error).kind === "generic") {
      logUnexpectedError("resend");
    }
  } catch {
    logUnexpectedError("resend");
  }

  cookieStore.set(
    RESEND_AT_COOKIE,
    String(Date.now()),
    cookieOptions(RESEND_COOLDOWN_SECONDS),
  );

  return {
    ok: true,
    message: RESEND_NEUTRAL_MESSAGE,
    cooldown: RESEND_COOLDOWN_SECONDS,
  };
}
