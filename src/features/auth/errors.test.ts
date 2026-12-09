import { describe, expect, it } from "vitest";

import { mapSignUpError, NEUTRAL_SIGNUP_MESSAGE } from "./errors";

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
