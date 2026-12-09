import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabasePublicEnv } from "./env";

/**
 * Refresca la sesión de Supabase en cada petición cuando hace falta.
 *
 * Este proxy no protege rutas: solo mantiene las cookies de sesión al día.
 * Si faltan las variables públicas, deja pasar la petición sin fallar para
 * que el build y los entornos sin configurar sigan funcionando.
 */
export async function updateSession(
  request: NextRequest,
): Promise<NextResponse> {
  const env = getSupabasePublicEnv();

  if (!env) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        // Las cookies nuevas deben estar también en el request para que los
        // Server Components de esta misma petición vean la sesión actualizada.
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });

        // Sin estas cabeceras un CDN podría cachear una respuesta con cookies
        // de sesión y servirla a otro usuario.
        Object.entries(headers).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
      },
    },
  });

  try {
    await supabase.auth.getClaims();
  } catch {
    // No hay rutas protegidas en este proxy. Un fallo puntual del servicio de
    // auth no debe tumbar toda la navegación.
  }

  return response;
}
