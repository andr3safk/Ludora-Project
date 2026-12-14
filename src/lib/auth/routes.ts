import { safeNextPath } from "@/features/auth/next-path";

/**
 * Prefijos de las rutas que requieren sesión.
 *
 * La comparación es sensible a mayúsculas a propósito: las rutas de Next
 * distinguen mayúsculas y `/Diary` es una ruta distinta de `/diary`.
 */
export const PRIVATE_PATH_PREFIXES = [
  "/diary",
  "/search",
  "/stats",
  "/profile",
] as const;

/** Rutas que solo tienen sentido sin sesión iniciada. */
export const AUTH_ONLY_PATHS = ["/login", "/register"] as const;

function stripQueryAndHash(pathname: string): string {
  const hashIndex = pathname.indexOf("#");
  const withoutHash =
    hashIndex === -1 ? pathname : pathname.slice(0, hashIndex);
  const queryIndex = withoutHash.indexOf("?");

  return queryIndex === -1 ? withoutHash : withoutHash.slice(0, queryIndex);
}

/**
 * Indica si la ruta necesita una sesión. Acepta valores con query o hash y
 * evita falsos positivos como `/diary-x` o `/search-avanzado`.
 */
export function isPrivatePath(pathname: string): boolean {
  const path = stripQueryAndHash(pathname);

  return PRIVATE_PATH_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

/**
 * Indica si la ruta es exactamente una de las reservadas para invitados.
 * `/register/check-email` no lo es: forma parte del flujo posterior al alta.
 */
export function isAuthOnlyPath(pathname: string): boolean {
  const path = stripQueryAndHash(pathname);

  return AUTH_ONLY_PATHS.some((authPath) => path === authPath);
}

function normalizeSearch(search: string): string {
  if (search.length === 0) {
    return "";
  }

  return search.startsWith("?") ? search : `?${search}`;
}

/**
 * Construye `/login?next=...` para volver a la ruta solicitada después de
 * iniciar sesión.
 *
 * El destino pasa por `safeNextPath`, así que las rutas externas, los valores
 * protocol-relative y los esquemas peligrosos caen al fallback `/diary` en vez
 * de viajar en el parámetro. El resultado siempre se codifica para no romper
 * la query del login.
 */
export function buildLoginRedirect(pathname: string, search = ""): string {
  const next = safeNextPath(`${pathname}${normalizeSearch(search)}`, "/diary");

  return `/login?next=${encodeURIComponent(next)}`;
}
