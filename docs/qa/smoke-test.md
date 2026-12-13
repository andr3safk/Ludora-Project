# Smoke test de staging — 10 minutos

**Cuándo:** después de cada despliegue de `develop` a Vercel Preview (staging).
**Tiempo máximo:** 10 minutos. Si algo falla, se detiene la prueba y se reporta.
**No sustituye** a la regresión ni a los casos de la historia; solo confirma que el
despliegue está sano.

## Datos de la ejecución

| Campo | Valor |
| --- | --- |
| Fecha | |
| Persona | |
| URL de staging | |
| Commit (`/api/health`) | |
| `environment` (`/api/health`) | Debe ser `preview` |
| Navegador / dispositivo | |

## 1. Despliegue y salud (2 min)

- [ ] La URL de staging responde y no muestra una pantalla de error de Vercel.
- [ ] `GET /api/health` devuelve `200` y `status: "ok"`.
- [ ] `environment` es `preview`.
- [ ] `commit` coincide con el commit desplegado (7 caracteres).
- [ ] La respuesta de `/api/health` no incluye secretos, stack traces ni claves
      distintas de `status`, `environment`, `commit` y `timestamp`.
- [ ] Sin sesión, `/` redirige a `/diary` y `/diary` encadena a `/login?next=...`.

## 2. Login, sesión y navegación privada (3 min)

- [ ] `/login` carga con los campos «Correo electrónico» y «Contraseña».
- [ ] Iniciar sesión con la cuenta de prueba de staging lleva a `/diary`.
- [ ] `/diary` carga y muestra el estado vacío “Aún no has agregado nada”.
- [ ] El enlace “Buscar juegos” del estado vacío lleva a `/search`.
- [ ] `/search`, `/stats` y `/profile` cargan sin error y muestran su título.
- [ ] La navegación marca la sección activa con `aria-current="page"`.
- [ ] Con sesión, `/login` y `/register` redirigen a `/diary`.
- [ ] Cerrar sesión desde la barra lateral o `/profile` lleva a `/login` y `/diary`
      vuelve a pedir sesión.
- [ ] Una ruta inexistente, por ejemplo `/smoke-inexistente`, muestra la 404 de Ludora.
- [ ] “Volver al diario” de la 404 lleva a `/diary` (con sesión).

## 3. Tema y responsive (2 min)

- [ ] A 360 px se ve el header móvil y la barra inferior con cuatro destinos.
- [ ] A 360 px el último contenido no queda tapado por la barra inferior.
- [ ] A 768 px aparece la barra lateral y desaparecen header móvil y barra inferior.
- [ ] A 1280 px la barra lateral sigue visible y el contenido no se solapa.
- [ ] No hay scroll horizontal en 360, 768 ni 1280 px.
- [ ] El selector de tema cicla Sistema → Claro → Oscuro → Sistema.
- [ ] Al recargar en oscuro, el primer pintado es oscuro (sin destello blanco).
- [ ] La página 404 respeta el tema claro y oscuro.

## 4. Accesibilidad básica (1 min)

- [ ] Al pulsar Tab aparece “Saltar al contenido” y es visible.
- [ ] Enter en el skip link lleva el foco al contenido principal.
- [ ] Los enlaces de navegación y el botón de tema reciben foco visible.
- [ ] Se puede navegar a `/search` solo con teclado.
- [ ] No hay trampa de foco al recorrer la página.

## 5. Rutas internas y Sentry (1 min)

- [ ] En staging, `/design` responde `200` y muestra “Sistema de diseño”.
- [ ] En staging, `/sentry-example-page` responde `200`.
- [ ] No se pulsa el botón de error de Sentry salvo que se esté probando Sentry; si se
      pulsa, se anota el enlace del evento y se revisa que el entorno sea `preview`.
- [ ] Si se probó Sentry, el evento aparece en el proyecto correcto y con source maps.

> **Bloqueadores de anuncios:** para probar Sentry, desactiva uBlock Origin, AdBlock o
> similar. Con el bloqueador activo, la petición puede quedar bloqueada y la página
> muestra “No se pudo conectar con Sentry”; eso no es un bug de Ludora. Vuelve a
> activarlo al terminar.

## 6. Cierre (1 min)

- [ ] La consola del navegador no muestra errores nuevos en las rutas revisadas.
- [ ] No hay peticiones fallidas repetidas en Network (excepto las esperadas de Sentry).
- [ ] El resultado del smoke se anota en la matriz de trazabilidad o en el issue del
      release.
- [ ] Si algo falló, se creó un bug con `bug-report-template.md` y se enlazó aquí.

## Resultado

- [ ] **Smoke pasado.** El despliegue de staging es apto para seguir con la regresión.
- [ ] **Smoke fallido.** Se detiene el release; enlace al bug: ______________________

## Notas

- No se ejecutan pruebas destructivas ni se usan datos reales.
- No se copian cookies, tokens ni valores de `.env.local` en este documento.
- Si el fallo es intermitente, se anota la frecuencia y el commit exacto.

## Ejecuciones

| Fecha | Entorno | Commit | Resultado | Informe |
| --- | --- | --- | --- | --- |
| 2026-12-02 23:30 | Preview (`preview`) | `7e0a4ee` | Pasado con observaciones | [`2026-12-02-smoke-staging.md`](./runs/2026-12-02-smoke-staging.md) |
