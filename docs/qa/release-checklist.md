# Checklist de release: `develop` → `main`

**Cuándo:** antes de pasar cambios de staging (`develop`) a producción (`main`).
**Regla:** si un punto obligatorio falla, no se hace el release. No se marca una casilla
sin haberla comprobado.

## 1. Código y CI

- [ ] La rama `develop` está actualizada y el árbol de trabajo está limpio.
- [ ] El CI de `develop` está en verde: lint, typecheck, tests y build.
- [ ] No hay conflictos pendientes con `main`.
- [ ] El PR de `develop` → `main` está creado y revisado.
- [ ] `pnpm check` pasa en local sobre el commit que se va a liberar.
- [ ] No se añadieron dependencias sin justificación y confirmación.

## 2. Pruebas

- [ ] El smoke test de staging pasó con el commit actual.
- [ ] Los casos de la historia están ejecutados y actualizados.
- [ ] No quedan bugs críticos ni altos abiertos.
- [ ] Los bugs medios tienen workaround documentado o aceptación explícita.
- [ ] Los flujos críticos existentes tienen su prueba E2E en verde.
- [ ] La matriz de trazabilidad está actualizada.
- [ ] Se revisaron los bugs escapados del release anterior, si los hubo.

## 3. Entorno y configuración

- [ ] Las variables de Vercel están revisadas para Production y Preview.
- [ ] Ningún secreto tiene prefijo `NEXT_PUBLIC_`.
- [ ] `VERCEL_ENV` no se configuró a mano: lo inyecta Vercel y vale `production` o
      `preview` según el despliegue.
- [ ] `NEXT_PUBLIC_VERCEL_ENV` está configurada a mano para Sentry: `production` en
      Production y `preview` en Preview (Vercel no la crea sola).
- [ ] `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y `SENTRY_PROJECT` están disponibles si se
      quieren subir source maps; sin ellos el build debe pasar igualmente.
- [ ] `DATABASE_URL` y `RAWG_API_KEY` son server-only.
- [ ] `.env.local` y `.env.sentry-build-plugin` siguen ignorados por git.
- [ ] No hay valores de prueba ni URLs temporales en la configuración de producción.

## 4. Base de datos y migraciones

- [ ] Las migraciones de Drizzle están generadas y revisadas.
- [ ] Las migraciones se aplicaron primero en staging y el smoke pasó.
- [ ] Hay una copia o plan de reversión antes de tocar producción.
- [ ] Las políticas RLS nuevas o modificadas están revisadas y probadas con dos
      usuarios.
- [ ] El proyecto de Supabase está activo (no pausado por inactividad).
- [ ] Si hay migración destructiva, está aprobada y tiene plan de recuperación.

## 5. Observabilidad

- [ ] Sentry recibe eventos en Preview y el entorno es `preview`.
- [ ] Sentry recibe eventos en Production y el entorno es `production`.
- [ ] Los stack traces tienen source maps cuando el token está configurado.
- [ ] `/api/health` devuelve el commit y el entorno correctos.
- [ ] No se están enviando datos personales ni secretos a Sentry.
- [ ] El logger de servidor no imprime datos sensibles.

## 6. Documentación y versión

- [ ] Hay nota de versión o resumen de cambios para el release.
- [ ] `docs/` está actualizado si cambió el comportamiento.
- [ ] Los casos nuevos están en `docs/qa/test-cases/`.
- [ ] La matriz de trazabilidad incluye la historia liberada.
- [ ] Se anotó la fecha, el commit y la persona responsable.

## 7. Publicación

- [ ] El PR `develop` → `main` está aprobado y el CI está en verde.
- [ ] Se hizo merge a `main` (solo con autorización explícita).
- [ ] El despliegue de Production terminó correctamente.
- [ ] `/api/health` en Production devuelve `environment: "production"` y el commit
      esperado.
- [ ] `/design` devuelve `404` en Production.
- [ ] `/sentry-example-page` y `/api/sentry-example-api` devuelven `404` en Production.
- [ ] Smoke test de producción pasado con una cuenta de prueba: login, `/diary`,
      `/search`, `/stats`, `/profile`, logout, 404, tema y responsive.

## 8. Post-release

- [ ] Se revisó Sentry durante los primeros 30 minutos.
- [ ] No hay errores nuevos críticos ni altos.
- [ ] Se verificó que los flujos principales siguen funcionando.
- [ ] Se actualizaron las métricas del release: casos, bugs por severidad y escapados.
- [ ] Si algo falla, se evaluó rollback y se documentó la decisión.

## Resultado

- [ ] **Release aprobado.** Fecha: __________ Commit: __________ Responsable: __________
- [ ] **Release bloqueado.** Motivo y enlace al bug: ______________________________
