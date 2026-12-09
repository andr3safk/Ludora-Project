import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { requireSupabasePublicEnv } from "./env";

/**
 * Cliente de Supabase para Server Components, route handlers y server actions.
 *
 * Crea un cliente nuevo por petición: reutilizarlo entre peticiones mezclaría
 * sesiones. No uses `getSession()` para confiar en la identidad; en servidor
 * se usa `getClaims()`.
 */
export async function createClient(): Promise<SupabaseClient> {
  const { url, key } = requireSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Los Server Components no pueden escribir cookies. El proxy es el
          // encargado de refrescar la sesión; no rompemos el render por esto.
        }
      },
    },
  });
}
