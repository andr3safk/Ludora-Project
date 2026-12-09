import { NextResponse, type NextRequest } from "next/server";

import {
  PENDING_EMAIL_COOKIE,
  RESEND_AT_COOKIE,
} from "@/features/auth/cookies";
import { safeNextPath } from "@/features/auth/next-path";
import { withErrorHandling } from "@/lib/api/errors";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_EMAIL_OTP_TYPES = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
] as const;

type AllowedEmailOtpType = (typeof ALLOWED_EMAIL_OTP_TYPES)[number];

function isAllowedEmailOtpType(
  value: string | null,
): value is AllowedEmailOtpType {
  return (
    value !== null &&
    ALLOWED_EMAIL_OTP_TYPES.some((allowedType) => allowedType === value)
  );
}

function redirectToFailure(request: NextRequest): NextResponse {
  return NextResponse.redirect(
    new URL("/verification-failed", request.url),
  );
}

/**
 * Confirma el correo con el enlace que envía Supabase.
 *
 * Acepta los dos flujos actuales: `token_hash` + `type` (verifyOtp) y `code`
 * (exchangeCodeForSession). Cualquier fallo de validación redirige a la página
 * de error; no se devuelve JSON ni se registran tokens o códigos.
 */
export const GET = withErrorHandling(async (request: NextRequest) => {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const otpType = url.searchParams.get("type");
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));

  if (!(tokenHash && isAllowedEmailOtpType(otpType)) && !code) {
    return redirectToFailure(request);
  }

  try {
    const supabase = await createClient();

    if (tokenHash && isAllowedEmailOtpType(otpType)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: otpType,
      });

      if (error) {
        return redirectToFailure(request);
      }
    } else if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (error) {
        return redirectToFailure(request);
      }
    } else {
      return redirectToFailure(request);
    }
  } catch {
    logger.error(
      "No se pudo confirmar el enlace de verificación",
      new Error("Error inesperado al confirmar el correo"),
      { stage: "auth-confirm" },
    );

    return redirectToFailure(request);
  }

  const successResponse = NextResponse.redirect(new URL(next, request.url));
  const expiredCookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  };

  // El correo pendiente y el enfriamiento del reenvío dejan de ser necesarios
  // cuando la cuenta ya está confirmada. Evitamos conservar PII en cookies.
  successResponse.cookies.set(
    PENDING_EMAIL_COOKIE,
    "",
    expiredCookieOptions,
  );
  successResponse.cookies.set(RESEND_AT_COOKIE, "", expiredCookieOptions);

  return successResponse;
});
