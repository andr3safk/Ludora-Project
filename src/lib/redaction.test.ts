import { describe, expect, it } from "vitest";

import { redactSensitiveValue } from "./redaction";

describe("redactSensitiveValue", () => {
  it("redacta email, password y token_hash sin dejar rastro del valor", () => {
    const email = "player@example.com";
    const password = "contraseña-secreta";
    const tokenHash = "token-hash-secreto";

    const result = redactSensitiveValue({
      email,
      password,
      token_hash: tokenHash,
    });

    expect(result).toEqual({
      email: "[REDACTED]",
      password: "[REDACTED]",
      token_hash: "[REDACTED]",
    });

    const serialized = JSON.stringify(result);

    for (const value of [email, password, tokenHash]) {
      expect(serialized).not.toContain(value);
    }
  });
});
