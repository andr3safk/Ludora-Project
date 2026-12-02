import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ENV_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SENTRY_DSN",
  "DATABASE_URL",
  "RAWG_API_KEY",
  "SENTRY_AUTH_TOKEN",
  "SENTRY_ORG",
  "SENTRY_PROJECT",
] as const;

type EnvKey = (typeof ENV_KEYS)[number];

const originalEnv = new Map<EnvKey, string | undefined>(
  ENV_KEYS.map((key) => [key, process.env[key]]),
);

const VALID_ENV: Record<EnvKey, string> = {
  NEXT_PUBLIC_SUPABASE_URL: "https://ejemplo.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publishable-key-de-prueba",
  NEXT_PUBLIC_SENTRY_DSN:
    "https://clave@o123456.ingest.sentry.io/123456789",
  DATABASE_URL: "postgresql://usuario:clave@localhost:5432/ludora",
  RAWG_API_KEY: "rawg-key-de-prueba",
  SENTRY_AUTH_TOKEN: "sentry-auth-token-de-prueba",
  SENTRY_ORG: "ludora-org",
  SENTRY_PROJECT: "ludora-project",
};

function setEnv(values: Partial<Record<EnvKey, string>>) {
  for (const key of ENV_KEYS) {
    const value = values[key];

    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

async function loadEnvModule() {
  // La validación se cachea solo cuando es válida, pero cada test debe partir
  // de un módulo limpio para no compartir el estado entre casos.
  vi.resetModules();
  return import("./env");
}

function captureError(action: () => unknown): Error {
  try {
    action();
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }

    throw error;
  }

  throw new Error("Se esperaba que la acción lanzara un error.");
}

beforeEach(() => {
  setEnv({});
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = originalEnv.get(key);

    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe("getClientEnv", () => {
  it("devuelve los valores esperados con un entorno válido", async () => {
    setEnv(VALID_ENV);
    const { getClientEnv } = await loadEnvModule();

    expect(getClientEnv()).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: VALID_ENV.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        VALID_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      NEXT_PUBLIC_SENTRY_DSN: VALID_ENV.NEXT_PUBLIC_SENTRY_DSN,
    });
  });

  it("trata un DSN vacío como ausente", async () => {
    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: VALID_ENV.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        VALID_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      NEXT_PUBLIC_SENTRY_DSN: "",
    });

    const { getClientEnv } = await loadEnvModule();

    expect(getClientEnv()).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: VALID_ENV.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        VALID_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      NEXT_PUBLIC_SENTRY_DSN: undefined,
    });
  });

  it("rechaza una URL inválida sin mostrar su valor", async () => {
    const marker = "valor-secreto-que-no-debe-aparecer";

    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: marker,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        VALID_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });

    const { getClientEnv } = await loadEnvModule();
    const error = captureError(() => getClientEnv());

    expect(error.message).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(error.message).toContain("Variables de entorno del cliente");
    expect(error.message).not.toContain(marker);
  });
});

describe("getServerEnv", () => {
  it("devuelve los valores esperados con un entorno válido", async () => {
    setEnv(VALID_ENV);
    const { getServerEnv } = await loadEnvModule();

    expect(getServerEnv()).toEqual(VALID_ENV);
  });

  it("lista solo los nombres de las variables inválidas o faltantes", async () => {
    const marker = "valor-secreto-que-no-debe-aparecer";

    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: marker,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        VALID_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      RAWG_API_KEY: VALID_ENV.RAWG_API_KEY,
      // DATABASE_URL falta a propósito.
    });

    const { getServerEnv } = await loadEnvModule();
    const error = captureError(() => getServerEnv());

    expect(error.message).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(error.message).toContain("DATABASE_URL");
    expect(error.message).not.toContain(marker);
    expect(error.message).not.toContain(
      VALID_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    );
    expect(error.message).not.toContain(VALID_ENV.RAWG_API_KEY);
  });

  it("indica DATABASE_URL y RAWG_API_KEY cuando faltan en el servidor", async () => {
    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: VALID_ENV.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        VALID_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });

    const { getServerEnv } = await loadEnvModule();
    const error = captureError(() => getServerEnv());

    expect(error.message).toContain(
      "Variables de entorno del servidor inválidas o faltantes",
    );
    expect(error.message).toContain("DATABASE_URL");
    expect(error.message).toContain("RAWG_API_KEY");
  });
});
