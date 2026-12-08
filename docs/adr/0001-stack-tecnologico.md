# ADR 0001: Stack tecnológico de Ludora

- **Estado:** Aceptada
- **Fecha:** 2026-12-01
- **Historia Jira:** LP-16 (1.1)

## Contexto

Ludora es una app web responsive para llevar un diario de videojuegos (luego películas
y series), con reseñas, estadísticas y un resumen anual. La construye una sola persona
con experiencia full-stack en TypeScript, con presupuesto de $0 (solo planes gratuitos)
y con la intención de llegar a una beta con testers.

Se priorizó: un solo lenguaje, poca infraestructura propia, accesibilidad, SEO en las
páginas públicas (perfiles y reseñas compartibles) y un modelo de datos que admita
nuevos tipos de contenido sin rehacerse.

## Decisión

| Capa | Elección |
|---|---|
| App (frontend y backend) | Next.js 16 (App Router), React 19, TypeScript |
| Estilos y componentes | Tailwind CSS 4, shadcn/ui sobre Base UI (preset Maia), next-themes |
| Base de datos y autenticación | Supabase (Postgres + Auth) con RLS |
| ORM y validación | Drizzle y Zod |
| API de videojuegos | RAWG (IGDB como plan B; se confirma en el spike 3.1) |
| Tests | Vitest (unitarios) y Playwright (E2E) |
| Errores | Sentry (solo errores, sin tracing ni replay) |
| Gestor de paquetes | pnpm |
| CI/CD y hosting | GitHub Actions y Vercel (plan Hobby) |

## Alternativas consideradas

- **SvelteKit o Remix:** buenas opciones, descartadas por el ecosistema (shadcn/ui,
  integraciones con Supabase) y la familiaridad con React.
- **Frontend y backend separados (SPA + API Node):** más piezas y más despliegues, y sin
  renderizado en servidor para los perfiles públicos.
- **Firebase u otra base NoSQL:** el dominio es relacional (usuarios, entradas, partidas,
  listas); SQL con RLS encaja mejor.
- **Autenticación propia:** más riesgo de seguridad y más tiempo; se usa Supabase Auth.
- **IGDB en lugar de RAWG:** es gratuita, pero su uso comercial requiere una alianza.
- **Cloudflare Pages en lugar de Vercel:** permite uso comercial gratis, pero Next.js es
  más delicado de configurar ahí. Es la ruta de migración si se monetiza.

## Consecuencias

**Positivas:** un solo lenguaje y tipos de punta a punta, previews por cada PR, RLS como
segunda barrera de seguridad y costo de $0 durante el desarrollo.

**Riesgos y mitigaciones:**

| Riesgo | Mitigación |
|---|---|
| El plan Hobby de Vercel es solo para uso no comercial | Migrar o pasar a Pro antes de monetizar |
| Supabase gratis pausa el proyecto tras una semana sin actividad | Mantener actividad en staging o un keep-alive; evaluar Pro antes del lanzamiento |
| Supabase gratis no incluye backups diarios | Respaldo propio con pg_dump programado |
| La conexión de Drizzle se salta RLS | Toda query de servidor filtra por el user_id de la sesión (ver docs/data-model.md) |
| RAWG: 20.000 peticiones al mes, atribución obligatoria y términos comerciales poco claros | Caché; confirmar con RAWG antes de monetizar |
| Next.js, shadcn y Sentry cambian rápido | Versiones fijas con lockfile; revisar changelogs al actualizar |

## Cuándo revisar esta decisión

- Al decidir monetizar la app.
- Si se superan los límites del plan gratuito de Supabase o de RAWG.
- Si surge la necesidad de apps nativas.
