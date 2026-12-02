import { z } from "zod";

/**
 * Validación de variables de entorno de Ludora.
 *
 * Este módulo es isomorfo a propósito (no importa "server-only"): `getClientEnv()`
 * se usa también en el cliente. En el servidor importa siempre desde
 * `@/lib/env.server`, que es el punto de entrada server-only.
 *
 * La validación es perezosa y se cachea solo cuando el resultado es válido, para
 * que `pnpm build` funcione sin variables definidas y para permitir reintentar
 * después de corregir el entorno.
 */

const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

const optionalHttpUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z
    .url({
      protocol: /^https?$/,
      error: "NEXT_PUBLIC_SENTRY_DSN debe ser una URL http(s) válida.",
    })
    .optional(),
);

const clientEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({
    protocol: /^https?$/,
    error: "NEXT_PUBLIC_SUPABASE_URL debe ser una URL http(s) válida.",
  }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no puede estar vacía."),
  NEXT_PUBLIC_SENTRY_DSN: optionalHttpUrl,
});

const serverEnvSchema = clientEnvSchema.extend({
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    error:
      "DATABASE_URL debe ser una URL de Postgres (postgres:// o postgresql://).",
  }),
  RAWG_API_KEY: z.string().min(1, "RAWG_API_KEY no puede estar vacía."),
  SENTRY_AUTH_TOKEN: optionalString,
  SENTRY_ORG: optionalString,
  SENTRY_PROJECT: optionalString,
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedClientEnv: ClientEnv | undefined;
let cachedServerEnv: ServerEnv | undefined;

function formatEnvError(
  scope: "cliente" | "servidor",
  error: z.ZodError,
): string {
  const names = Array.from(
    new Set(
      error.issues
        .map((issue) => issue.path[0])
        .filter((name): name is PropertyKey => name !== undefined)
        .map(String),
    ),
  );

  return `Variables de entorno del ${scope} inválidas o faltantes: ${names.join(
    ", ",
  )}. Revisa .env.example y la configuración de Vercel.`;
}

export function getClientEnv(): ClientEnv {
  if (cachedClientEnv) {
    return cachedClientEnv;
  }

  // Next solo inlinea `process.env.NEXT_PUBLIC_*` si se lee la propiedad de forma
  // explícita; no sustituyas esto por un acceso dinámico ni por destructuring.
  const result = clientEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  });

  if (!result.success) {
    throw new Error(formatEnvError("cliente", result.error));
  }

  cachedClientEnv = result.data;
  return cachedClientEnv;
}

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error(
      "getServerEnv() solo se puede usar en el servidor. En el cliente usa getClientEnv().",
    );
  }

  if (cachedServerEnv) {
    return cachedServerEnv;
  }

  const result = serverEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    DATABASE_URL: process.env.DATABASE_URL,
    RAWG_API_KEY: process.env.RAWG_API_KEY,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
    SENTRY_AUTH_TOKEN: process.env.SENTRY_AUTH_TOKEN,
    SENTRY_ORG: process.env.SENTRY_ORG,
    SENTRY_PROJECT: process.env.SENTRY_PROJECT,
  });

  if (!result.success) {
    throw new Error(formatEnvError("servidor", result.error));
  }

  cachedServerEnv = result.data;
  return cachedServerEnv;
}
