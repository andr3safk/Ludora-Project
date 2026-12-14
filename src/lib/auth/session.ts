import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { safeNextPath } from "@/features/auth/next-path";
import { createClient } from "@/lib/supabase/server";

import { buildLoginRedirect } from "./routes";

export type CurrentUser = {
  id: string;
  email: string | null;
};

function userFromClaims(claims: {
  sub?: unknown;
  email?: unknown;
}): CurrentUser | null {
  const id = claims.sub;

  if (typeof id !== "string" || id.length === 0) {
    return null;
  }

  return {
    id,
    email: typeof claims.email === "string" ? claims.email : null,
  };
}

/**
 * Usuario autenticado de la petición actual, o `null` si no hay sesión válida.
 *
 * La identidad se obtiene con `getClaims()`, que verifica la firma del token;
 * nunca con `getSession()`. Cualquier fallo (variables de entorno ausentes,
 * error del servicio o claims incompletos) se trata como «sin sesión».
 *
 * Se memoiza con `cache` para que repetir la comprobación en un mismo render
 * no repita la verificación.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();

    if (error || !data) {
      return null;
    }

    return userFromClaims(data.claims);
  } catch {
    return null;
  }
});

/**
 * Exige una sesión y, si no existe, redirige al login conservando el destino.
 *
 * `redirect` lanza una excepción interna de Next para cortar el render; por eso
 * se llama al final y no dentro de un try/catch.
 */
export async function requireUser(nextPath?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (user) {
    return user;
  }

  const destination = buildLoginRedirect(safeNextPath(nextPath, "/diary"));

  redirect(destination);
}
