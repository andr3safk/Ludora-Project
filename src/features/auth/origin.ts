import "server-only";

import { headers } from "next/headers";

function firstHeaderValue(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const [first] = value.split(",");
  const trimmed = first?.trim();

  return trimmed ? trimmed : null;
}

function isValidHost(host: string): boolean {
  if (host.length === 0) {
    return false;
  }

  // Un host no puede traer espacios, saltos de línea ni delimitadores de URL
  // o credenciales. Así no se puede convertir en otra ruta u origen.
  return !/[\s/\\?#@]/.test(host);
}

function isLocalHost(host: string): boolean {
  const hostname = host.startsWith("[")
    ? host.slice(0, host.indexOf("]") + 1)
    : host.split(":")[0];

  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]"
  );
}

function normalizeHost(value: string | undefined): string | null {
  if (!value) {
    return null;
  }

  const withoutProtocol = value.replace(/^https?:\/\//i, "");
  const [host] = withoutProtocol.split("/");

  if (!host || !isValidHost(host)) {
    return null;
  }

  try {
    return new URL(`https://${host}`).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Hosts que Vercel inyecta automáticamente. No son variables nuevas del
 * proyecto: sirven para comprobar que `x-forwarded-host` corresponde al
 * despliegue actual y no a un valor arbitrario.
 */
function getAllowedVercelHosts(): Set<string> {
  const hosts = new Set<string>();

  for (const value of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    const host = normalizeHost(value);

    if (host) {
      hosts.add(host);
    }
  }

  return hosts;
}

/**
 * Origen público de la petición actual, para construir los enlaces de
 * verificación que Supabase envía por correo.
 *
 * Detrás de Vercel los headers `x-forwarded-*` son la fuente fiable; `next`
 * solo conoce el origen interno del servidor. El host se contrasta con los
 * hosts automáticos del despliegue (o con localhost) para no generar enlaces
 * a un dominio arbitrario a partir de un `Host` manipulado.
 */
export async function getRequestOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const host =
    firstHeaderValue(requestHeaders.get("x-forwarded-host")) ??
    firstHeaderValue(requestHeaders.get("host"));

  if (!host || !isValidHost(host)) {
    throw new Error("No se pudo determinar el origen de la petición.");
  }

  const normalizedHost = host.toLowerCase();
  const allowedVercelHosts = getAllowedVercelHosts();
  const isAllowedVercelHost = allowedVercelHosts.has(normalizedHost);

  if (!isLocalHost(normalizedHost) && !isAllowedVercelHost) {
    throw new Error("El origen de la petición no está permitido.");
  }

  const forwardedProto = firstHeaderValue(
    requestHeaders.get("x-forwarded-proto"),
  );
  const protocol = isLocalHost(normalizedHost)
    ? forwardedProto === "https"
      ? "https"
      : "http"
    : "https";

  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    throw new Error("No se pudo determinar el origen de la petición.");
  }
}
