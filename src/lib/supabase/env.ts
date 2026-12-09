/**
 * Lectura explícita de las variables públicas de Supabase.
 *
 * Este módulo es isomorfo: lo usan el cliente de navegador, el de servidor y
 * el proxy. Next solo inlinea `process.env.NEXT_PUBLIC_*` cuando se accede a
 * la propiedad de forma explícita, así que no uses un acceso dinámico.
 */

export type SupabasePublicEnv = {
  url: string;
  key: string;
};

export function getSupabasePublicEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return null;
  }

  return { url, key };
}

export function requireSupabasePublicEnv(): SupabasePublicEnv {
  const env = getSupabasePublicEnv();

  if (!env) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL y/o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Revisa .env.example y la configuración de Vercel.",
    );
  }

  return env;
}
