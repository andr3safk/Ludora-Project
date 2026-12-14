import { describe, expect, it } from "vitest";

import {
  EMAIL_NOT_CONFIRMED_MESSAGE,
  GENERIC_SIGN_IN_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
  mapSignInError,
  mapSignUpError,
  NEUTRAL_SIGNUP_MESSAGE,
  RATE_LIMIT_MESSAGE,
} from "./errors";

describe("mapSignUpError", () => {
  it("detecta una contraseña débil", () => {
    expect(
      mapSignUpError({
        code: "weak_password",
        message: "Password should be at least 6 characters.",
      }),
    ).toEqual({
      kind: "password",
      message: "La contraseña no cumple la política de seguridad.",
    });
  });

  it("detecta el límite de intentos por código", () => {
    expect(
      mapSignUpError({ code: "over_email_send_rate_limit" }).kind,
    ).toBe("rate-limit");
    expect(
      mapSignUpError({ code: "over_request_rate_limit" }).kind,
    ).toBe("rate-limit");
  });

  it("detecta el límite de intentos por estado y mensaje", () => {
    expect(mapSignUpError({ status: 429 }).kind).toBe("rate-limit");
    expect(
      mapSignUpError({
        message:
          "For security purposes, you can only request this after 53 seconds.",
      }).kind,
    ).toBe("rate-limit");
  });

  it("detecta un nombre de usuario duplicado", () => {
    expect(
      mapSignUpError({
        message:
          'duplicate key value violates unique constraint "profiles_username_key"',
      }).kind,
    ).toBe("username");

    expect(
      mapSignUpError({
        code: "unexpected_failure",
        message: "Database error saving new user",
      }).kind,
    ).toBe("username");
  });

  it("detecta un correo inválido", () => {
    expect(mapSignUpError({ code: "email_address_invalid" }).kind).toBe(
      "email",
    );
    expect(
      mapSignUpError({
        message: "Unable to validate email address: invalid format",
      }).kind,
    ).toBe("email");
  });

  it("trata un correo ya registrado como neutro", () => {
    const result = mapSignUpError({
      code: "user_already_exists",
      message: "User already registered",
    });

    expect(result.kind).toBe("email-exists");
    expect(result.message).toBe(NEUTRAL_SIGNUP_MESSAGE);
  });

  it("detecta un fallo al enviar el correo de confirmación", () => {
    expect(
      mapSignUpError({
        code: "email_send_failed",
        message: "Error sending confirmation email",
      }),
    ).toEqual({
      kind: "email-send",
      message:
        "No pudimos enviar el correo de verificación; inténtalo en unos minutos.",
    });
  });

  it("no filtra detalles de un error desconocido", () => {
    const result = mapSignUpError(
      new Error("detalle-técnico-que-no-debe-salir"),
    );

    expect(result).toEqual({
      kind: "generic",
      message: "No pudimos crear la cuenta. Inténtalo de nuevo.",
    });
    expect(result.message).not.toContain("detalle-técnico");
  });
});

describe("mapSignInError", () => {
  it("trata credenciales inválidas y cuenta bloqueada igual", () => {
    const invalid = mapSignInError({
      code: "invalid_credentials",
      message: "Invalid login credentials",
    });
    const banned = mapSignInError({
      code: "user_banned",
      message: "User is banned",
    });
    const notFound = mapSignInError({ code: "user_not_found" });

    for (const result of [invalid, banned, notFound]) {
      expect(result.kind).toBe("invalid-credentials");
      expect(result.message).toBe(INVALID_CREDENTIALS_MESSAGE);
    }
  });

  it("detecta el correo sin verificar", () => {
    expect(mapSignInError({ code: "email_not_confirmed" })).toEqual({
      kind: "email-not-confirmed",
      message: EMAIL_NOT_CONFIRMED_MESSAGE,
    });

    expect(mapSignInError({ message: "Email not confirmed" })).toEqual({
      kind: "email-not-confirmed",
      message: EMAIL_NOT_CONFIRMED_MESSAGE,
    });
  });

  it("detecta el límite de intentos por código, estado y mensaje", () => {
    for (const error of [
      { code: "over_request_rate_limit" },
      { code: "over_email_send_rate_limit" },
      { status: 429 },
      {
        message:
          "For security purposes, you can only request this after 53 seconds.",
      },
      { message: "Too many requests" },
    ]) {
      expect(mapSignInError(error)).toEqual({
        kind: "rate-limit",
        message: RATE_LIMIT_MESSAGE,
      });
    }
  });

  it("no filtra detalles técnicos de un error desconocido", () => {
    const result = mapSignInError(
      new Error("detalle-técnico-que-no-debe-salir"),
    );

    expect(result).toEqual({
      kind: "generic",
      message: GENERIC_SIGN_IN_MESSAGE,
    });
    expect(result.message).not.toContain("detalle-técnico");
  });
});
