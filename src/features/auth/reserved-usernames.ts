const RESERVED_USERNAMES = [
  "admin",
  "administrator",
  "root",
  "support",
  "soporte",
  "help",
  "ayuda",
  "api",
  "auth",
  "login",
  "logout",
  "register",
  "registro",
  "signup",
  "signin",
  "settings",
  "ajustes",
  "profile",
  "perfil",
  "diary",
  "diario",
  "search",
  "buscar",
  "stats",
  "estadisticas",
  "design",
  "ludora",
  "www",
  "u",
  "me",
  "null",
  "undefined",
] as const;

const RESERVED_USERNAMES_SET = new Set<string>(RESERVED_USERNAMES);

/**
 * Los nombres reservados chocan con rutas de la app o con identidades que
 * podrían confundirse con la marca o con el equipo. Se comparan sin distinguir
 * mayúsculas.
 */
export function isReservedUsername(value: string): boolean {
  return RESERVED_USERNAMES_SET.has(value.trim().toLowerCase());
}
