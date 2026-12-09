import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { requireSupabasePublicEnv } from "./env";

let browserClient: SupabaseClient | undefined;

/**
 * Cliente de Supabase para el navegador. Se crea en la primera llamada para
 * que importar este módulo no lance si todavía no hay variables de entorno.
 */
export function createClient(): SupabaseClient {
  if (!browserClient) {
    const { url, key } = requireSupabasePublicEnv();
    browserClient = createBrowserClient(url, key);
  }

  return browserClient;
}
