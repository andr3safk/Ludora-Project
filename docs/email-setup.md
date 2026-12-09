# Correo de autenticación de Ludora (LP-22)

Guía operativa del correo que usa Supabase Auth para el registro y la verificación de
cuenta. El flujo técnico está en [`docs/auth.md`](./auth.md) y la decisión de
arquitectura en el [ADR 0002](./adr/0002-autenticacion-y-correo.md).

**Alcance:** registro con verificación de correo. Login, cierre de sesión y
recuperación de contraseña son de la historia 2.2 y no se documentan aquí.

## Por qué se necesita un SMTP propio

El servidor de correo integrado de Supabase sirve para una primera prueba, pero no
para operar el registro:

- Envía como máximo **2 correos por hora**.
- Solo entrega a **miembros del equipo** del proyecto de Supabase; cualquier otro
  destinatario recibe el error `Email address not authorized`.
- En proyectos gratuitos nuevos, Supabase **bloquea la edición de las plantillas**
  hasta configurar un SMTP propio.

Por eso las pruebas con alias o con personas fuera del equipo fallan, y no se puede
ajustar el enlace de confirmación a la ruta `/auth/confirm` de la app.

## Proveedor elegido: Brevo

Se usa **Brevo** con su plan gratuito:

- **300 correos al día**.
- Verificación de **un remitente** (single sender), suficiente para staging.
- Servidor SMTP público `smtp-relay.brevo.com`, puerto `587`.

### Alternativas descartadas

| Alternativa | Motivo para descartarla |
| --- | --- |
| SMTP integrado de Supabase | 2 correos por hora, solo al equipo y plantillas bloqueadas en proyectos gratuitos nuevos. No sirve para pruebas reales. |
| Resend | Su plan gratuito exige un dominio propio para enviar a destinatarios que no sean la propia cuenta. |

## Configuración paso a paso

1. Crear una cuenta en Brevo.
2. En **Senders**, verificar el remitente `<correo-remitente>`. Brevo enviará un
   correo de confirmación a esa dirección; hay que abrirlo y confirmar.
3. En **SMTP & API**, generar una **SMTP key**. Es una credencial distinta de la
   contraseña de la cuenta: no sirve la contraseña personal. Guardarla como
   `<smtp-key>` fuera del repositorio.
4. En Supabase, abrir **Authentication → Emails → SMTP Settings** y rellenar:
   - **Host:** `smtp-relay.brevo.com`
   - **Port:** `587`
   - **Username:** `<smtp-login>`
   - **Password:** `<smtp-key>`
   - **Sender email:** `<correo-remitente>`
   - **Sender name:** `Ludora`
5. Guardar los cambios y esperar a que Supabase confirme que el SMTP está activo.
6. Revisar **Authentication → Rate Limits**. Con SMTP propio, Supabase sube el tope
   de envío a **30 correos por hora** (ajustable). El límite real también depende de
   la cuota de Brevo.

> La SMTP key no es la contraseña de Brevo ni la `service_role` de Supabase. No debe
> pegarse en issues, commits, capturas ni chats.

## Cómo probar el envío

1. En Supabase, ir a **Authentication → Users → Add user → Send invitation**.
2. Usar un alias de prueba, por ejemplo `<alias>@example.com`.
   - Si el trigger de perfil ya está aplicado, añadir en **User Metadata**
     `{"username":"qa_<alias>"}`. Sin ese dato, el alta se revierte porque
     `public.profiles.username` es obligatorio.
3. Revisar la bandeja de entrada y la carpeta de **Spam**.
4. Revisar en Brevo **Transactional → Logs** (o el histórico SMTP) que el envío
   aparezca como entregado y sin rebote.
5. Abrir el enlace del correo y comprobar que aterriza en
   `<staging-url>/auth/confirm` (o en el dominio correspondiente), no en la raíz.
6. Borrar el usuario de prueba en **Authentication → Users**. El perfil se elimina en
   cascada por la FK a `auth.users`.

Para probar el flujo completo, usar el formulario `/register` de la app. Es el único
camino que envía el `username` en `raw_user_meta_data`.

## Problemas frecuentes

| Síntoma | Causa | Solución |
| --- | --- | --- |
| `Email address not authorized` al enviar | El SMTP propio no está activo; Supabase sigue usando el servidor integrado y el destinatario no es del equipo. | Configurar y guardar el SMTP en **Authentication → Emails → SMTP Settings**; verificar el remitente en Brevo. |
| Error de límite o HTTP `429` | Tope por hora de Supabase (30/h con SMTP propio) o cuota de 300 correos al día de Brevo. | Esperar, revisar **Rate Limits** y el consumo en Brevo; ajustar el tope si hace falta. |
| El correo no llega | Está en spam, el remitente no está verificado o se usó la contraseña de la cuenta en lugar de la SMTP key. | Revisar spam; verificar **Senders**; regenerar la SMTP key y volver a guardarla; usar la key, no la contraseña. |
| El enlace lleva a la raíz | **Redirect URLs** no coincide con el origen desde el que se registró la persona. | Añadir el patrón correcto (`http://localhost:3000/**`, `<staging-url>/**` o `https://*-<team-slug>.vercel.app/**`) y guardar. |
| `404` en `/diary/auth/confirm` | **Site URL** incluye una ruta al final (por ejemplo `<staging-url>/diary`). | Dejar **Site URL** como `<staging-url>`, sin ruta final; el enlace debe ser `<staging-url>/auth/confirm`. |
| El usuario aparece verificado sin haber recibido el correo | **Confirm email** está apagado. | Activarlo en **Authentication → Sign In / Providers → Email**; repetir con un usuario nuevo. |
| El enlace falla en otro navegador | Limitación del flujo PKCE: el `code` se canjea con el verificador guardado en el navegador que inició el registro. | Abrir el enlace en el mismo navegador; solicitar un enlace nuevo; o migrar la plantilla a `token_hash` (ver pendientes). |

## Rotación y seguridad

Si la SMTP key se filtra o se sospecha que quedó expuesta:

1. Revocarla en Brevo (**SMTP & API**).
2. Generar una nueva.
3. Actualizarla en Supabase (**Authentication → Emails → SMTP Settings**).
4. Guardar y enviar un correo de prueba.
5. Revisar los logs de Brevo por si hubo envíos no reconocidos.

La key vive únicamente en el dashboard de Supabase y en el gestor de secretos de
Brevo. Nunca va al repositorio, a Vercel, a un issue ni a un chat. La aplicación no
lee ni necesita credenciales SMTP: Supabase las usa en su servidor.

## Pendientes y deuda técnica

1. **Remitente dedicado:** hoy el remitente es una cuenta personal visible para
   quien se registre. Antes de invitar a personas fuera del círculo cercano hay que
   cambiarlo por una cuenta dedicada al proyecto.
2. **Dominio propio:** configurar SPF, DKIM y DMARC para mejorar la entrega y reducir
   la probabilidad de caer en spam.
3. **Plantilla de confirmación con `token_hash`:** ahora que hay SMTP propio se puede
   editar la plantilla para usar
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`. Este flujo
   evita la limitación de PKCE al abrir el enlace en otro navegador.
4. **Cuota de Brevo:** vigilar el tope de **300 correos al día** y definir qué hacer
   si se alcanza (esperar, cambiar de proveedor o pasar a un plan superior).

## Estado real de la configuración manual (2026-12-08)

Solo las casillas marcadas están verificadas. El resto queda pendiente de revisión
por el responsable.

- [x] SMTP propio con Brevo configurado y probado (correo de invitación recibido).
- [x] Proveedor Email habilitado y Confirm email en ON.
- [x] Longitud mínima de contraseña en 8 (Authentication → Sign In / Providers → Email).
- [x] Site URL = URL base de staging SIN ruta al final.
- [x] Redirect URLs `http://localhost:3000/**`, `<staging-url>/**` y
      `https://*-<team-slug>.vercel.app/**` (NO usar `https://*.vercel.app/**`).
- [x] Remitente verificado en Brevo.
- [ ] Remitente dedicado del proyecto (hoy es una cuenta personal) — por verificar por
      el responsable.
- [ ] Dominio propio con SPF, DKIM y DMARC — por verificar por el responsable.
- [ ] Plantilla de confirmación con `token_hash` — por verificar por el responsable.
- [ ] Cuota de 300 correos al día de Brevo revisada y con alertas — por verificar por
      el responsable.
- [ ] Prueba de entrega en Gmail, Outlook y otro proveedor — por verificar por el
      responsable.
- [ ] Rotación de la SMTP key documentada y probada — por verificar por el responsable.
- [ ] Logs y rebotes de Brevo revisados periódicamente — por verificar por el
      responsable.
- [ ] Rate limit de Supabase ajustado y documentado — por verificar por el responsable.
