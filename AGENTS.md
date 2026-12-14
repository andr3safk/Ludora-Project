# Ludora: contexto del proyecto

## Qué es
Ludora es una app web responsive (mobile-first) para llevar un diario de los videojuegos
que juegas durante el año, con reseñas, calificaciones, estadísticas y un resumen anual
estilo "Wrapped". A futuro se sumarán películas y series con la misma estructura, por eso
el modelo de datos usa una entidad genérica "Entrada" con un campo `tipo`.
Referencias de producto: Letterboxd, Backloggd, Grouvee.

## Stack (versiones reales instaladas)
- Next.js 16 (App Router, `src/`), React 19, TypeScript 5.9, Tailwind CSS 4
- UI: shadcn/ui sobre Base UI, preset Maia, iconos Hugeicons
- Backend: Next.js (route handlers y server actions)
- Base de datos y auth: Supabase (Postgres + Auth) con `@supabase/ssr`
- ORM: Drizzle (`drizzle-orm`, `drizzle-kit`), validación con Zod 4
- Gráficas: Recharts
- Tests: Vitest (unitarios, solo en `src/**/*.test.ts(x)`), Playwright (E2E en `tests/`)
- API de juegos: RAWG (solo desde el servidor, con caché)
- Gestor de paquetes: **pnpm 11** únicamente (nunca npm ni yarn). Node 24.
- Entorno local: Arch Linux, shell zsh.
- Presupuesto: $0, solo planes gratuitos. Antes de proponer un servicio nuevo, confirma
  que tiene plan gratis y qué límites tiene.

## Estructura
src/app (rutas), src/components/ui (shadcn), src/features/{diary,games-search,stats},
src/lib/{db,supabase,rawg}, src/types, tests/ (Playwright).

## Reglas de trabajo (obligatorias)
1. Idioma: responde en español. El código, nombres de variables y commits en inglés o
   español neutro, pero consistente con lo existente.
2. Antes de dar algo por terminado, ejecuta `pnpm check` (lint + typecheck + test + build)
   y corrige hasta que pase. Nunca digas "listo" sin haberlo corrido.
3. Cambios pequeños y enfocados, uno por historia de Jira. No refactorices cosas que no
   se pidieron.
4. No instales dependencias nuevas sin explicar para qué y pedir confirmación.
5. Nunca subas ni imprimas secretos. Las claves viven en `.env.local` (ignorado por git).
   `.env.example` sí se versiona, sin valores. `RAWG_API_KEY`, `DATABASE_URL` y
   `SENTRY_AUTH_TOKEN` jamás llevan el prefijo `NEXT_PUBLIC_`. La clave pública de
   Supabase es `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (formato `sb_publishable_...`).
   `.env.sentry-build-plugin` es secreto y también está ignorado por git.
6. No hagas push, merge ni cambios en `main` o `develop`. Trabaja en la rama actual
   (`feature/LP-XX-descripcion`). No hagas `git push` salvo que te lo pida explícitamente.
7. Commits en formato `tipo(LP-XX): mensaje` (feat, fix, chore, docs, test, refactor).
8. Siempre cubre estados de carga, vacío y error, y verifica que la UI funcione en móvil
   y escritorio. Accesibilidad básica: teclado, contraste, etiquetas.
9. Si algo es ambiguo o hay varias opciones, pregunta antes de decidir.

## Notas técnicas que ya nos costaron un error
- pnpm 11 guarda la aprobación de build scripts en `pnpm-workspace.yaml` (`allowBuilds`),
  no en `package.json`. Debe incluir `esbuild: true`.
- `packageManager` se declara solo en `package.json`; el workflow de CI NO debe repetir
  la versión de pnpm.
- `LayoutProps`, `PageProps` y `RouteContext` son tipos globales generados por Next:
  el script `typecheck` debe ser `next typegen && tsc --noEmit`.
- Vitest no debe tocar `tests/` (es de Playwright).
- `.gitignore` ignora `.env*`: debe existir la excepción `!.env.example`.
- El perfil público `/@usuario` requiere un `rewrite` en `next.config.ts` hacia
  `/u/[username]` (las carpetas con `@` son slots en Next).

## Sistema de diseño
- Usa solo tokens semánticos (`bg-background`, `text-foreground`, `bg-primary`,
  `border-input`, etc.); nunca colores hex sueltos en componentes.
- El texto sobre naranja es SIEMPRE negro (`text-primary-foreground`). Para naranja
  como texto usa `text-primary-text`; para enlaces, `text-link`.
- Reutiliza los componentes de `src/components/ui/` antes de crear uno nuevo y añade
  sus variantes a la página `/design`.
- Mobile-first: prueba 360px, 768px y 1280px, en claro y oscuro. La barra inferior
  móvil debe respetar `env(safe-area-inset-bottom)` y los objetivos táctiles de 44px.
- Todo texto de interfaz va en español.
- Toda pantalla cubre estados de carga, vacío y error. Usa `EmptyState`, `Skeleton` y
  los toasts con `toastWithUndo` cuando corresponda.

## Errores y logging
- Usa `src/lib/logger.ts` en servidor; no uses `console.log` con datos de usuario.
  El logger redacta claves sensibles y `logger.error` reporta a Sentry.
- `src/lib/api/errors.ts`: `apiError()` para respuestas uniformes y
  `withErrorHandling()` para envolver todos los route handlers. No captures errores
  internos de Next: el wrapper reenvía `notFound`, `redirect` y `connection()`.
- Sentry solo se inicializa en producción/preview con `NEXT_PUBLIC_SENTRY_DSN`. No
  envíes datos personales: `sendDefaultPii` está desactivado y `beforeSend` limpia
  cookies, `authorization`, query strings y variables de entorno.
- Las páginas de error muestran un mensaje genérico en español y `error.digest` como
  «Código de referencia». Nunca muestres `error.message` ni detalles técnicos.
- La página y la API de ejemplo de Sentry solo existen en local y preview; en
  producción devuelven 404.
- Los source maps solo se suben con `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y
  `SENTRY_PROJECT`. Sin ellos el build debe pasar.
- Detalles en `docs/observability.md`.

## QA
- Cada historia nueva debe traer sus casos en `docs/qa/test-cases/` y actualizar
  `docs/qa/traceability-matrix.md`.
- Los flujos críticos (registro, login y agregar al diario) deben tener prueba E2E con
  Playwright antes de cerrar la historia.
- Los bugs se reportan con `docs/qa/bug-report-template.md`.
- Nunca marques un caso como pasado sin haberlo ejecutado y adjuntado evidencia.
- Cada historia se prueba antes de cerrarla; al final del sprint se hace una regresión
  completa. La regresión de fin de sprint no sustituye la QA de cada historia.
- El plan, el smoke test y el checklist de release viven en `docs/qa/`.

## Plan del producto (Jira, prefijo LP)
Fase 1 (MVP): fundamentos y CI, auth, catálogo/búsqueda de juegos, diario, reseñas.
Luego: sesiones de juego, metas anuales, estadísticas y resumen anual, perfil público.
Fase 2: listas, social, importaciones (Steam/CSV), PWA. Fase 3: películas y series.
Prioridad actual: cerrar la Épica 1 (repo, CI/CD, modelo de datos, sistema de diseño).

## Auth y correo

- En servidor y en el proxy usa `getClaims()` para validar la sesión. Nunca confíes
  en `getSession()`: solo lee la cookie y no verifica la firma.
- La comprobación autoritativa de una ruta privada es `requireUser()` en
  `src/app/(app)/layout.tsx`. El proxy solo adelanta la redirección y refresca cookies;
  nunca confíes solo en el proxy.
- Toda ruta privada nueva se añade a `PRIVATE_PATH_PREFIXES` en
  `src/lib/auth/routes.ts` y vive bajo `(app)`. El test de navegación debe seguir
  pasando.
- El logout se hace siempre por `<form>` POST y con `signOut({ scope: "local" })`.
  No uses un enlace GET ni el scope global por defecto.
- El login usa mensajes genéricos para credenciales inválidas. No reveles si un correo
  existe; el caso `email_not_confirmed` solo puede mostrar un mensaje específico
  mientras GoTrue mantenga el orden contraseña → confirmación.
- Nunca pongas claves secretas ni la `service_role` de Supabase en el cliente. La
  única clave pública es `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- No reveles si un correo existe: registro y reenvío usan mensajes neutros y el mismo
  flujo exista o no la cuenta.
- No registres PII (correo, contraseña, tokens, cookies) en logs ni en Sentry.
- Valida siempre el parámetro `next` con `safeNextPath` antes de redirigir.
- Las credenciales SMTP viven solo en el dashboard de Supabase; nunca en el repo, en
  Vercel ni en un chat.
- Todo cambio de auth o de correo actualiza `docs/auth.md` y `docs/email-setup.md`, y
  trae sus casos de QA en `docs/qa/test-cases/`.
