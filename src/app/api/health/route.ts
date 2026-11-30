import { connection } from "next/server";

// `cacheComponents` no permite `export const dynamic = "force-dynamic"`.
// `connection()` fuerza render dinámico en cada petición, que es el equivalente
// soportado en Next 16 para un health check sin caché.
export async function GET() {
  await connection();

  return Response.json({
    status: "ok",
    environment: process.env.VERCEL_ENV ?? "local",
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    timestamp: new Date().toISOString(),
  });
}
