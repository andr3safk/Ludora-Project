import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  buildLoginRedirect,
  isAuthOnlyPath,
  isPrivatePath,
} from "@/lib/auth/routes";

import { getSupabasePublicEnv } from "./env";

const SESSION_RESPONSE_HEADERS = [
  "cache-control",
  "expires",
  "pragma",
] as const;

function addNoStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "private, no-store");

  return response;
}

/**
 * Crea una redirección conservando las cookies y las cabeceras de sesión que
 * Supabase haya podido refrescar durante la petición. Si no se copian, el
 * navegador pierde el token renovado al seguir el redirect.
 */
function createRedirectResponse(
  url: URL,
  sessionResponse: NextResponse | null,
): NextResponse {
  const redirectResponse = NextResponse.redirect(url);

  if (sessionResponse) {
    sessionResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });

    for (const header of SESSION_RESPONSE_HEADERS) {
      const value = sessionResponse.headers.get(header);

      if (value !== null) {
        redirectResponse.headers.set(header, value);
      }
    }
  }

  return addNoStore(redirectResponse);
}

function redirectToLogin(
  request: NextRequest,
  nextPath: string,
  sessionResponse: NextResponse | null,
): NextResponse {
  const url = new URL(buildLoginRedirect(nextPath), request.url);

  return createRedirectResponse(url, sessionResponse);
}

/**
 * Mantiene la sesión de Supabase al día y protege las rutas privadas.
 *
 * - Las rutas privadas exigen claims válidos; cualquier fallo se trata como
 *   «sin sesión» (fail closed) y redirige al login con el destino original.
 * - Las rutas de invitado (`/login`, `/register`) redirigen al diario si ya
 *   hay sesión.
 * - Sin variables públicas, las rutas privadas también redirigen al login para
 *   que el build y los entornos sin configurar no expongan contenido.
 */
export async function updateSession(
  request: NextRequest,
): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname;
  const search = request.nextUrl.search;
  const privatePath = isPrivatePath(pathname);
  const authOnlyPath = isAuthOnlyPath(pathname);
  const env = getSupabasePublicEnv();

  if (!env) {
    if (privatePath) {
      return redirectToLogin(request, `${pathname}${search}`, null);
    }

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

  let userId: string | null = null;

  try {
    const { data, error } = await supabase.auth.getClaims();

    if (!error && data) {
      const { sub } = data.claims;

      if (typeof sub === "string" && sub.length > 0) {
        userId = sub;
      }
    }
  } catch {
    // Un fallo al verificar la sesión se trata como «sin usuario».
  }

  if (userId === null && privatePath) {
    return redirectToLogin(request, `${pathname}${search}`, response);
  }

  if (userId !== null && authOnlyPath) {
    return createRedirectResponse(new URL("/diary", request.url), response);
  }

  if (privatePath || authOnlyPath) {
    addNoStore(response);
  }

  return response;
}
