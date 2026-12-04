---
title: "Variables de entorno"
description: "Todas las variables de entorno, actuales y previstas: para qué sirven, si son públicas o secretas, sus valores de desarrollo, cómo quedaron en Vercel (proyecto, secretas *sensitive*, Preview) y el problema de .gitignore con .env.example."
keywords: ["env", ".env.local", ".env.example", "variables de entorno", "SUPABASE", "SERVICE_ROLE", "WEBPAY", "FLOW", "CRON_SECRET", "NEXT_PUBLIC", "secretos", "vercel", "sensitive", "preview"]
related: ["01-fundamentos/entorno-local.md", "06-implementacion/integrar-supabase.md", "07-referencia/checklist-produccion.md", "06-implementacion/hoja-de-ruta.md"]
source: [".env.example", ".gitignore", "src/lib/supabase/admin.ts", "src/lib/rate-limit-server.ts", "src/lib/payments/config.ts", "src/lib/email/send.ts"]
estado: "vigente"
---

# Variables de entorno

> **Úsalo cuando:** agregas configuración, o algo falla por una variable que falta.

## Tabla

| Variable | Estado | Pública | Valor de desarrollo | Uso |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ en uso | Sí | `https://nswchmyzgcutyehhuche.supabase.co` | Clientes de Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✅ en uso | Sí | MCP `supabase` → `get_publishable_keys` (`sb_publishable_…`) | `src/lib/supabase/config.ts`: clientes público y de usuario, y el proxy |
| `SUPABASE_SECRET_KEY` | ✅ en uso (verificada el 2026-10-23) | **No (secreta)** | Dashboard → Project Settings → API Keys (`sb_secret_…`; la legacy `service_role` también sirve) | `src/lib/supabase/admin.ts`: pasarelas, crons y el rate limiting (`src/lib/rate-limit-server.ts` llama con ella a `rate_limit_count`, `rate_limit_hit` y `purge_rate_limits`, M14). Si falta o falla, el rate limiting es fail-open: deja pasar y escribe `[rate-limit]` en el log (D-005) |
| `NEXT_PUBLIC_SITE_URL` | ✅ en uso (fase 6) | Sí | `http://localhost:3310` (el puerto de `next start`; con túnel, su URL) | `return_url` de Webpay, `urlReturn`/`urlConfirmation`/`urlCallBack` de Flow, enlaces de los correos, destino de los 303 de los retornos, `metadataBase`, `robots.txt` y `sitemap.xml`. Queda fija en el build. Se lee con `publicSiteUrl()` (`src/lib/site-url.ts`): si falta, usa `https://${VERCEL_URL}` (previews, D-040) |
| `WEBPAY_ENV` | ✅ en uso | No | `integration` | Elige el host de Transbank (`production` → `webpay3g.transbank.cl`) |
| `WEBPAY_COMMERCE_CODE` | ✅ en uso | No | `597055555532` | Header `Tbk-Api-Key-Id` |
| `WEBPAY_API_KEY` | ✅ en uso | **No** | `579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A36B1C` (de integración, es pública) | Header `Tbk-Api-Key-Secret` |
| `FLOW_API_URL` | ✅ en uso | No | `https://sandbox.flow.cl/api` | URL base. No la escribas en el código |
| `FLOW_API_KEY` | ✅ en uso | No | La de sandbox (Flow sandbox → *Mis datos → Integraciones*; también se puede leer en Vercel, no es *sensitive*) | `apiKey` |
| `FLOW_SECRET_KEY` | ✅ en uso | **No** | La de sandbox (Flow sandbox → *Mis datos → Integraciones*) | Firma `s` |
| `CRON_SECRET` | ✅ en uso | **No** | String aleatorio de 64 hex (`crypto.randomBytes(32)`) | `Authorization: Bearer …` de `/api/cron/expirar-pedidos` (Vercel Cron lo envía solo si la variable existe en el proyecto). En producción, un valor distinto al local |
| `ANON_CLEANUP_ENABLED` | ✅ en uso (fase 7.8, D-033) · **sin definir en Vercel** (no borra) | No | Vacía en `.env.local` | `true` activa la limpieza de invitados del cron diario (`src/lib/auth/anon-cleanup.ts`): borra los anónimos sin pedidos con 30 días sin actividad, hasta 500 por ejecución. Sin la variable, o con cualquier otro valor, el cron solo cuenta (`dryRun: true` en el log `[cron] limpiar-anonimos`). Se lee en cada ejecución, pero Vercel aplica una variable nueva o cambiada recién en el próximo deploy: después de definirla, redespliega. Decisión del dueño (28-10-2026): definirla cuando lo apruebe, después de ver los logs |
| `BANK_NAME`, `BANK_ACCOUNT_TYPE`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_HOLDER`, `BANK_ACCOUNT_RUT`, `BANK_ACCOUNT_EMAIL` | ✅ en uso (**reales** desde el 25-10-2026) | No | `.env.local`: Itaú · Cuenta corriente · 0232155780 · Lucas Ignacio Salazar Cartes · 20.630.500-2 · lucassalazarc@outlook.com. `.env.example` conserva los de ejemplo del diseño | *Transferencia pendiente* y el correo con los datos (`bankDetails()` en `src/lib/payments/config.ts`). ✅ También en Vercel (Production y Preview) |
| `RESEND_API_KEY` | ✅ en uso (desde el 25-10-2026) | **No** | Llave `almacen-local` de Resend (`re_…`, *Sending access*, solo `mail.audazia.dev`). Vacía: los correos se omiten con un aviso `[email] Sin RESEND_API_KEY…` | `src/lib/email/send.ts` (D-022). En producción, otra llave (`almacen-produccion`) |
| `BEST_SELLERS_SINCE` | ✅ en uso (fase 7.7, D-032) · **sin definir en Vercel** | No | Vacía en `.env.local`. Para probar: `2026-01-01T00:00:00-03:00` | Fecha ISO desde la que *Los más vendidos* cuenta los pedidos pagados (`src/app/(tienda)/page.tsx` → `getBestSellers`). Vacía o inválida: el Inicio muestra *Destacados*. Se lee en el build **y** en cada revalidación del Inicio (trampa 93): en Vercel, definirla en Production al lanzar y redesplegar (T17) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | ⏳ nueva (03-12-2026, T8) · **sin definir** | No | Vacía hasta que el dueño tenga el buzón | Buzón real de la tienda (`STORE.contactEmail` en `src/lib/store.ts`). Definida y válida: es el correo de contacto de todo el sitio y de los correos, que llevan `reply_to` y dicen *respóndenos* (`STORE.acceptsReplies`). Vacía o inválida: `hola@almacen.cl` (de ejemplo) y *escríbenos a …*. `NEXT_PUBLIC_`: queda fija en el build; en Vercel, definirla en Production y Preview y redesplegar |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | ✅ en `.env.local` (04-12-2026, D-035) · ⏳ **sin definir en Vercel** | Sí (es pública) | `0x4AAAAAAGf5jvWpNQAxnPIH` (widget *Almacén*, hostnames `audazia.dev` y `localhost`). Sin cuenta de Cloudflare: `1x00000000000000000000AA` (site key de prueba, siempre pasa) | Site key de Cloudflare Turnstile para el captcha de Supabase Auth (`CAPTCHA_SITE_KEY` en `src/lib/auth/captcha.ts`). Definida: Ingresar, Crear cuenta, *¿Olvidaste tu contraseña?* y el invitado muestran el widget y envían `captchaToken`. Vacía: sin widget ni token. La *Secret key* **no** va aquí: se pega en Supabase (*Authentication → Bot and Abuse Protection*). Definirla en Vercel y redesplegar **antes** de activar el captcha en Supabase. Queda fija en el build |
| `EMAIL_FROM` | ✅ en uso | No | `Audazia <pedidos@mail.audazia.dev>` | Remitente; el dominio (`mail.audazia.dev`) está verificado en Resend. *Audazia* desde el 04-12-2026 (antes *Almacén*), también en Vercel; si cambia, cambiarlo también en el SMTP de Supabase Auth |

`GITHUB_PERSONAL_ACCESS_TOKEN` no es de la app: la usa el MCP `github` y vive como variable de entorno del usuario de Windows (no en `.env.local`). Token *fine-grained* limitado al repositorio `Luckillash/shop`.

Las credenciales que usan los MCP `flow` y `transbank` son de esos servidores (hoy en `../flow-mcp/` y `../transbank-mcp/`), no de la app: las de Flow sandbox se copiaron a `.env.local` el 2026-10-25.

**`.env.local` se perdió al mover el proyecto fuera de OneDrive** (no se copió). Se restauró el 04-12-2026: los valores públicos (Supabase URL y publishable por MCP, Webpay de integración), los de Vercel que no son *sensitive* (`FLOW_API_KEY`, datos bancarios, `EMAIL_FROM`) y un `CRON_SECRET` local nuevo. Los secretos (`SUPABASE_SECRET_KEY`, `FLOW_SECRET_KEY`, `RESEND_API_KEY`) los pega el dueño desde cada panel: Vercel no deja leerlos (trampa 98). Si vuelves a mover el proyecto, copia `.env.local` a mano (está en `.gitignore`).

## En Vercel

Primer despliegue: 25-10-2026 (`dpl_4JNAArWFKKNiZ4cWJdupzYwedcCS`, commit `e7a0578`).

| Qué | Cómo quedó |
|---|---|
| Proyecto | `shop` (`prj_B1J18wYtEqSEEY8dwFGpAziwU62q`), equipo `lucas-projects-d43692ba`, plan **Hobby** (cron diario, D-021) |
| Git | `Luckillash/shop`, rama de producción `main`: **cada push a `main` despliega** |
| Dominios | `audazia.dev` (producción, HTTPS de Vercel) y `www.audazia.dev` → 308 a `audazia.dev` |
| Región de las funciones | `iad1` (Washington, us-east-1). **Supabase está en `us-west-2` (Oregón)**, deducido el 04-12-2026 de la IP del servidor de la BD (`inet_server_addr()`, rango `2600:1f14::/34` de AWS us-west-2). Cada consulta cruza Estados Unidos; la región que coincide es `pdx1` (Portland). Cambio pendiente por decisión del dueño ([hoja de ruta, fase 8](../06-implementacion/hoja-de-ruta.md#fase-8--pasar-a-producción-)) |
| Variables (Production y Preview) | 19, copiadas de `.env.local` salvo: `NEXT_PUBLIC_SITE_URL=https://audazia.dev` (desde el 04-12-2026, solo en Production; D-040) y un `CRON_SECRET` propio (distinto del local) |
| Secretas | `SUPABASE_SECRET_KEY`, `WEBPAY_API_KEY`, `FLOW_SECRET_KEY`, `CRON_SECRET` y `RESEND_API_KEY` se cargaron como *sensitive*: **no se pueden volver a leer** desde Vercel. Para disparar el cron a mano (o para `pg_cron`, D-021) hay que generar un `CRON_SECRET` nuevo, cargarlo y redesplegar |
| Sin definir todavía | `BEST_SELLERS_SINCE` (al lanzar, con la fecha de lanzamiento, por ejemplo `2026-11-15T00:00:00-03:00`; T17) y `ANON_CLEANUP_ENABLED` (`true` borra cada día hasta 500 invitados sin pedidos con 30 días sin actividad; T18). Las dos se aplican recién en el próximo deploy. Ver las [tareas del dueño](../06-implementacion/hoja-de-ruta.md#tareas-del-dueño) |

- ✅ **`NEXT_PUBLIC_SITE_URL` solo en Production** (04-12-2026, D-040). En un preview, `publicSiteUrl()` usa la URL del despliegue (`VERCEL_URL`), así que el `return_url` de Webpay, `urlReturn`/`urlConfirmation` de Flow, los enlaces de los correos y las canónicas ya no van a `audazia.dev`. Para probar pagos en un preview hace falta, además, un *Protection Bypass* (trampa 116).
- **`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`:** no se define (D-041). En Vercel la clave sale del build y todas las instancias de un despliegue la comparten.
- **`FLOW_API_KEY`** está como *encrypted* (Vercel la marca como `readable-secret`). Con la de sandbox da igual; al cargar la de producción, hazlo como *sensitive*, igual que `FLOW_SECRET_KEY` (T24 en la hoja de ruta).
- **Resend de producción:** en Vercel quedó la llave local (`almacen-local`), que comparte la llave entre el equipo del dueño y producción. Falta la llave `almacen-produccion` (*Sending access* solo para `mail.audazia.dev`): la crea el dueño en Resend → *API Keys* y la carga **él mismo** en Vercel (`RESEND_API_KEY`, Production), para que no pase por el chat. Después, redesplegar y comprobar con un pedido por transferencia que llega el correo.
- **Para producción** también faltan las credenciales de producción de Webpay (`WEBPAY_ENV=production`, `WEBPAY_COMMERCE_CODE`, `WEBPAY_API_KEY`) y Flow (`FLOW_API_URL=https://www.flow.cl/api`, `FLOW_API_KEY`, `FLOW_SECRET_KEY`). Ver el [checklist de producción](checklist-produccion.md).

## Reglas

- `NEXT_PUBLIC_*` se incluye en el JavaScript del navegador al compilar. Nunca pongas un secreto con ese prefijo.
- Los módulos que leen secretos llevan `import "server-only"`.
- Lee las variables en un solo lugar por dominio (por ejemplo, `src/lib/payments/config.ts`) y falla con un mensaje claro si falta alguna.
- Las variables `NEXT_PUBLIC_*` quedan fijas en el build: si cambian, hay que volver a compilar.

## `.env.example` se versiona

`.gitignore` ignora `.env*`, pero desde la fase 0 tiene la excepción `!.env.example`. Cuando agregues una variable, pon su nombre (sin valores secretos) en `.env.example`. (El proyecto todavía no es un repositorio git.)
