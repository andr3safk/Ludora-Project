import { describe, expect, it } from "vitest";

import {
  fieldErrorsFromZod,
  loginFieldErrorsFromZod,
  loginSchema,
  registerSchema,
} from "./schemas";

const validInput = {
  email: "player@example.com",
  username: "player_1",
  password: "una-contraseña-larga",
};

function parse(input: {
  email: string;
  username: string;
  password: string;
}) {
  return registerSchema.safeParse(input);
}

describe("registerSchema", () => {
  it("acepta datos válidos", () => {
    const result = parse(validInput);

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data).toEqual(validInput);
    }
  });

  it("normaliza el correo a minúsculas y sin espacios", () => {
    const result = parse({
      ...validInput,
      email: "  PLAYER@Example.COM ",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.email).toBe("player@example.com");
    }
  });

  it("normaliza el nombre de usuario a minúsculas y sin espacios", () => {
    const result = parse({
      ...validInput,
      username: "  Player_One ",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.username).toBe("player_one");
    }
  });

  it("rechaza nombres de usuario reservados sin distinguir mayúsculas", () => {
    for (const username of ["admin", "ADMIN", "Ludora", " Login "]) {
      const result = parse({ ...validInput, username });
      const errors = result.success
        ? {}
        : fieldErrorsFromZod(result.error);

      expect(result.success).toBe(false);
      expect(errors.username).toBe("Ese nombre de usuario no está disponible.");
    }
  });

  it("rechaza todas las variantes reservadas del criterio de LP-22", () => {
    const reserved = [
      "admin",
      "administrator",
      "root",
      "support",
      "soporte",
      "help",
      "ayuda",
      "api",
      "auth",
      "login",
      "logout",
      "register",
      "registro",
      "signup",
      "signin",
      "settings",
      "ajustes",
      "profile",
      "perfil",
      "diary",
      "diario",
      "search",
      "buscar",
      "stats",
      "estadisticas",
      "design",
      "ludora",
      "www",
      "u",
      "me",
      "null",
      "undefined",
    ];

    for (const username of reserved) {
      expect(parse({ ...validInput, username }).success).toBe(false);
    }
  });

  it("exige entre 3 y 20 caracteres para el nombre de usuario", () => {
    expect(parse({ ...validInput, username: "ab" }).success).toBe(false);
    expect(parse({ ...validInput, username: "a".repeat(21) }).success).toBe(
      false,
    );
    expect(parse({ ...validInput, username: "abc" }).success).toBe(true);
    expect(parse({ ...validInput, username: "a".repeat(20) }).success).toBe(
      true,
    );
  });

  it("rechaza espacios, acentos y guiones en el nombre de usuario", () => {
    for (const username of ["user name", "usuário", "user-name", "user.name"]) {
      expect(parse({ ...validInput, username }).success).toBe(false);
    }
  });

  it("exige entre 8 y 72 caracteres de contraseña", () => {
    expect(parse({ ...validInput, password: "a".repeat(7) }).success).toBe(
      false,
    );
    expect(parse({ ...validInput, password: "a".repeat(8) }).success).toBe(
      true,
    );
    expect(parse({ ...validInput, password: "a".repeat(72) }).success).toBe(
      true,
    );
    expect(parse({ ...validInput, password: "a".repeat(73) }).success).toBe(
      false,
    );
  });

  it("no permite una contraseña igual al correo, sin distinguir mayúsculas", () => {
    const result = parse({
      email: "Player@Example.com",
      username: "player_1",
      password: "PLAYER@EXAMPLE.COM",
    });
    const errors = result.success ? {} : fieldErrorsFromZod(result.error);

    expect(result.success).toBe(false);
    expect(errors.password).toBe(
      "La contraseña no puede ser igual a tu correo electrónico.",
    );
  });

  it("no permite una contraseña igual al nombre de usuario", () => {
    const result = parse({
      email: "player@example.com",
      username: "Player_One",
      password: "PLAYER_ONE",
    });
    const errors = result.success ? {} : fieldErrorsFromZod(result.error);

    expect(result.success).toBe(false);
    expect(errors.password).toBe(
      "La contraseña no puede ser igual a tu nombre de usuario.",
    );
  });

  it("rechaza un correo inválido con un mensaje en español", () => {
    const result = parse({
      ...validInput,
      email: "no-es-un-correo",
    });
    const errors = result.success ? {} : fieldErrorsFromZod(result.error);

    expect(result.success).toBe(false);
    expect(errors.email).toBe("Escribe un correo electrónico válido.");
  });

  it("asigna cada error a su campo", () => {
    const result = parse({
      email: "no-es-un-correo",
      username: "a",
      password: "corta",
    });
    const errors = result.success ? {} : fieldErrorsFromZod(result.error);

    expect(errors.email).toBeDefined();
    expect(errors.username).toBeDefined();
    expect(errors.password).toBeDefined();
  });
});

describe("loginSchema", () => {
  it("acepta una contraseña de un solo carácter", () => {
    const result = loginSchema.safeParse({
      email: "player@example.com",
      password: "x",
    });

    expect(result.success).toBe(true);
  });

  it("rechaza una contraseña vacía", () => {
    const result = loginSchema.safeParse({
      email: "player@example.com",
      password: "",
    });
    const errors = result.success ? {} : loginFieldErrorsFromZod(result.error);

    expect(result.success).toBe(false);
    expect(errors.password).toBe("Escribe tu contraseña.");
  });

  it("acepta hasta 72 caracteres y rechaza 73", () => {
    const base = { email: "player@example.com" };

    expect(
      loginSchema.safeParse({ ...base, password: "a".repeat(72) }).success,
    ).toBe(true);

    const tooLong = loginSchema.safeParse({
      ...base,
      password: "a".repeat(73),
    });
    const errors = tooLong.success
      ? {}
      : loginFieldErrorsFromZod(tooLong.error);

    expect(tooLong.success).toBe(false);
    expect(errors.password).toBe(
      "La contraseña no puede tener más de 72 caracteres.",
    );
  });

  it("normaliza el correo igual que el registro", () => {
    const result = loginSchema.safeParse({
      email: "  PLAYER@Example.COM ",
      password: "x",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.email).toBe("player@example.com");
    }
  });

  it("rechaza un correo inválido", () => {
    const result = loginSchema.safeParse({
      email: "no-es-un-correo",
      password: "x",
    });
    const errors = result.success ? {} : loginFieldErrorsFromZod(result.error);

    expect(result.success).toBe(false);
    expect(errors.email).toBe("Escribe un correo electrónico válido.");
  });

  it("solo devuelve errores de email y password", () => {
    const result = loginSchema.safeParse({
      email: "no-es-un-correo",
      password: "",
      username: "",
    });
    const errors = result.success ? {} : loginFieldErrorsFromZod(result.error);

    expect(Object.keys(errors).sort()).toEqual(["email", "password"]);
  });
});
