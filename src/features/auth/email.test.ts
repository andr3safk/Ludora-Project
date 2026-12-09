import { describe, expect, it } from "vitest";

import { maskEmail } from "./email";

describe("maskEmail", () => {
  it("oculta la parte local dejando el dominio", () => {
    expect(maskEmail("juan@gmail.com")).toBe("j***@gmail.com");
    expect(maskEmail("playera@example.com")).toBe("p***@example.com");
  });

  it("oculta por completo los correos sin estructura reconocible", () => {
    expect(maskEmail("sin-arroba")).toBe("***");
    expect(maskEmail("@example.com")).toBe("***");
    expect(maskEmail("usuario@")).toBe("***");
  });

  it("no revela una parte local de un solo carácter", () => {
    expect(maskEmail("j@gmail.com")).toBe("***");
  });

  it("ignora espacios alrededor del correo", () => {
    expect(maskEmail("  juan@gmail.com  ")).toBe("j***@gmail.com");
  });
});
