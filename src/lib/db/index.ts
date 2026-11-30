import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { getServerEnv } from "../env.server";
import * as schema from "./schema";

function createDb() {
  const { DATABASE_URL } = getServerEnv();

  // `prepare: false` es obligatorio con Supabase (PgBouncer en modo transaction).
  const client = postgres(DATABASE_URL, { prepare: false });

  return drizzle(client, { schema });
}

let db: ReturnType<typeof createDb> | undefined;

/**
 * Devuelve el cliente de Drizzle. La conexión se crea en la primera llamada,
 * no al importar el módulo, para que el build funcione sin variables de entorno.
 */
export function getDb(): ReturnType<typeof createDb> {
  if (!db) {
    db = createDb();
  }

  return db;
}

export type Database = ReturnType<typeof getDb>;
