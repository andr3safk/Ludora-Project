# Despliegue de Ludora

Ludora se despliega en Vercel. `main` es producción y las demás ramas generan
despliegues de Preview; `develop` se usa como staging.

## Ramas y entornos

| Rama        | Entorno de Vercel | Notas                                                         |
| ----------- | ----------------- | ------------------------------------------------------------- |
| `main`      | Production        | Despliegue automático. Es la rama de producción del proyecto. |
| `develop`   | Preview (staging) | Cada push genera una URL de Preview que actúa como staging.   |
| `feature/*` | Preview           | Cada push genera una URL de Preview para revisar el cambio.   |

En Vercel, configura `main` como Production Branch
(Settings → Git → Production Branch). Cualquier rama distinta de la de producción
se despliega como Preview.

## Variables de entorno

| Variable                               | Local (`.env.local`) | Vercel (Settings → Environment Variables) | Ámbito                                                             |
| -------------------------------------- | -------------------- | ----------------------------------------- | ------------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`             | Sí                   | Production, Preview y Development         | Cliente y servidor. Se incluye en el bundle del navegador.         |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí                   | Production, Preview y Development         | Cliente y servidor. Es pública, pero depende de las políticas RLS. |
| `DATABASE_URL`                         | Sí                   | Production y Preview                      | Solo servidor. Nunca debe llevar el prefijo `NEXT_PUBLIC_`.        |
| `RAWG_API_KEY`                         | Sí                   | Production y Preview                      | Solo servidor. Nunca debe llevar el prefijo `NEXT_PUBLIC_`.        |
| `NEXT_PUBLIC_SENTRY_DSN`               | Opcional             | Production y Preview (opcional)           | Pública. Sin DSN, Sentry queda desactivado.                        |
| `SENTRY_AUTH_TOKEN`                    | Opcional             | Production y Preview                      | Solo build. Secreto. Nunca debe llevar el prefijo `NEXT_PUBLIC_`.  |
| `SENTRY_ORG`                           | Opcional             | Production y Preview                      | Solo build. Organización de Sentry.                                |
| `SENTRY_PROJECT`                       | Opcional             | Production y Preview                      | Solo build. Proyecto de Sentry.                                    |
| `NEXT_PUBLIC_VERCEL_ENV`               | Opcional             | Production y Preview                      | Pública. Distingue `production` de `preview` en Sentry.            |

Los valores no se guardan en el repositorio. Si staging y producción usan proyectos
de Supabase distintos, configura en cada entorno de Vercel las credenciales que
correspondan.

`SENTRY_AUTH_TOKEN` solo se usa durante el build para subir source maps. Si falta
el token, o faltan `SENTRY_ORG` / `SENTRY_PROJECT`, la subida se desactiva y
`pnpm build` termina correctamente. El token no se necesita en runtime.

En local, el wizard de Sentry puede crear `.env.sentry-build-plugin` con el token
de subida. Ese archivo es secreto y está ignorado por git; no se versiona ni se
imprime. Para el resto de variables locales se usa `.env.local`.

La validación de estas variables es perezosa (`src/lib/env.ts`): no se ejecuta al
importar los módulos, así que el build no necesita que estén definidas. Se valida
en la primera llamada real a `getClientEnv()` o `getServerEnv()`. Las variables de
Sentry son opcionales.

Después de crear o cambiar una variable en Vercel hay que generar un nuevo
despliegue para que el cambio se aplique. Las variables `NEXT_PUBLIC_*` se
inlinean en el bundle durante el build.

## Variables que inyecta Vercel

`VERCEL_ENV` y `VERCEL_GIT_COMMIT_SHA` las proporciona Vercel automáticamente. No
se configuran a mano en Settings → Environment Variables.

- `VERCEL_ENV` vale `production`, `preview` o `development` según el despliegue.
- `VERCEL_GIT_COMMIT_SHA` contiene el SHA completo del commit desplegado.

En local no existen, por lo que `/api/health` informa `environment: "local"` y
`commit: null`.

Vercel **no** crea `NEXT_PUBLIC_VERCEL_ENV` automáticamente. Para que Sentry
distinga los errores de staging de los de producción, créala a mano en Vercel:

- En Production: `NEXT_PUBLIC_VERCEL_ENV=production`
- En Preview: `NEXT_PUBLIC_VERCEL_ENV=preview`

Si no está definida, Sentry usa `NODE_ENV`. Como Vercel compila también los
Preview con `NODE_ENV=production`, sin esta variable staging y producción
aparecerían en el mismo entorno de Sentry.

## Configuración manual de Supabase Auth y SMTP

LP-22 **no añade variables de entorno nuevas**. El registro usa las mismas variables
públicas de Supabase (`NEXT_PUBLIC_SUPABASE_URL` y
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`); la configuración de auth y correo vive en el
dashboard de Supabase y en Brevo.

En **Authentication → URL Configuration**:

- **Site URL:** `<staging-url>`, sin ruta al final. En local, `http://localhost:3000`.
- **Redirect URLs:** `http://localhost:3000/**`, `<staging-url>/**` y
  `https://*-<team-slug>.vercel.app/**`. No usar `https://*.vercel.app/**`.
- Si **Site URL** incluye una ruta (por ejemplo `<staging-url>/diary`), el enlace del
  correo termina en `/diary/auth/confirm` y devuelve 404.

En **Authentication → Sign In / Providers → Email**:

- **Confirm email:** ON.
- **Longitud mínima de contraseña:** 8.

En **Authentication → Emails → SMTP Settings**:

- Configurar el SMTP propio de Brevo con las credenciales del dashboard. No se
  guardan en el repositorio, en Vercel ni en este documento; la guía está en
  [`docs/email-setup.md`](./email-setup.md).
- Verificar el remitente en Brevo antes de enviar.
- Revisar **Rate Limits**: con SMTP propio, Supabase parte de 30 correos por hora
  (ajustable).

La configuración de producción usará el dominio real (`<dominio>`) cuando exista. No
se documentan valores reales de staging ni credenciales.

El flujo técnico, las reglas de username y la validación de `next` están en
[`docs/auth.md`](./auth.md).

## Observabilidad

Sentry, el logger de servidor y el formato de errores de API se documentan en
[`docs/observability.md`](./observability.md).

## Verificar un despliegue

El endpoint público `/api/health` no consulta la base de datos ni expone secretos.
Sirve para comprobar que el despliegue responde y en qué entorno está:

```bash
curl -s https://<dominio>/api/health
```

Ejemplo de respuesta:

```json
{
  "status": "ok",
  "environment": "preview",
  "commit": "abc1234",
  "timestamp": "2026-11-29T12:00:00.000Z"
}
```

En local, con `pnpm dev` corriendo:

```bash
curl -s http://localhost:3000/api/health
```

## Archivos de entorno

`.env.local` nunca se commitea: `.gitignore` ignora `.env*`. `.env.example` sí se
versiona (excepción `!.env.example`) y solo contiene los nombres de las variables,
sin valores.

## Verificación local

`pnpm check` (lint + typecheck + test + build) debe pasar sin ninguna variable de
entorno definida. Las pruebas unitarias de `src/lib/env.test.ts` establecen sus
propios valores y los restauran al terminar.

## Plan de Vercel

El plan Hobby de Vercel es gratuito y está limitado a uso no comercial. Ludora se
mantiene en ese plan mientras no genere ingresos; si el proyecto pasa a ser
comercial, habrá que cambiar de plan.
