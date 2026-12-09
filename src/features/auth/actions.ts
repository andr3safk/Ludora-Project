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
  mapSignUpError,
  RESEND_NEUTRAL_MESSAGE,
  type SignUpErrorResult,
} from "./errors";
import { getRequestOrigin } from "./origin";
import { fieldErrorsFromZod, registerSchema } from "./schemas";
import type { RegisterState, RegisterValues, ResendState } from "./types";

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

function logUnexpectedError(stage: string): void {
  logger.error(
    "Error inesperado en la autenticación",
    new Error("Error inesperado en la autenticación"),
    { stage },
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
