---
title: "Checklist para pasar a producción"
description: "Lista de verificación antes de publicar la tienda, con los pasos de cada tarea: seguridad, Supabase (ajustes, base compartida, borrar datos de prueba), pagos (validación de Transbank, credenciales de Flow, Vercel Pro y cron), correos, datos legales, calidad y verificación final."
keywords: ["producción", "checklist", "deploy", "lanzamiento", "seguridad", "validación transbank", "credenciales", "HTTPS", "advisors", "npm audit", "legal", "datos de prueba", "borrar pedidos", "rate limiting", "vercel pro", "resend"]
related: ["06-implementacion/hoja-de-ruta.md", "07-referencia/variables-de-entorno.md", "06-implementacion/pagos-webpay-plus.md", "06-implementacion/pagos-flow.md", "08-estado/avance.md"]
source: ["../transbank/documentación/07-referencia/checklist-produccion.md", "../flow/documentación/07-referencia/checklist-produccion.md", "node_modules/next/dist/docs/app/guides/production-checklist.md", "pendientes de producción y del despliegue (consolidados el 2026-12-03)"]
estado: "vigente"
---

# Checklist de producción

> **Úsalo cuando:** te preparas para publicar o cierras una tarea de la [fase 8 de la hoja de ruta](../06-implementacion/hoja-de-ruta.md#fase-8--pasar-a-producción-). La hoja de ruta dice **qué** falta, quién y con qué prioridad; aquí están los **pasos**. Revisa también los checklists de Flow y Transbank (en `source`) y la guía `production-checklist.md` de Next.

**Cuando el dueño termine algo**, que le avise al agente qué hizo (por ejemplo: *"Ya pasé a Vercel Pro; voy con un proyecto de Supabase nuevo"*). El agente vuelve a desplegar, comprueba cada punto y actualiza este checklist, la hoja de ruta, el avance y el registro de cambios.

## Seguridad
- [ ] `SUPABASE_SECRET_KEY`, `WEBPAY_API_KEY`, `FLOW_SECRET_KEY`, `CRON_SECRET` y `RESEND_API_KEY` solo en el servidor, nunca con `NEXT_PUBLIC_`. En Vercel están como *sensitive* (no se pueden volver a leer).
- [ ] `get_advisors` (security y performance) de Supabase sin errores, justo antes de publicar. Corrido el 04-12-2026: sin errores, solo avisos aceptados (*Leaked password protection* resuelto el mismo día), 7 índices sin uso y *Auth DB connections* fijo (INFO).
- [x] *Leaked password protection* activada en Supabase por el dueño (04-12-2026): *Authentication → Sign In / Providers → Email* (o *Password security*). Comprobado con `get_advisors` (security): el aviso `auth_leaked_password_protection` ya no aparece.
- [x] *Require current password when updating* activa en Supabase desde el 04-12-2026 (D-037); probada por el dueño en `audazia.dev` (la actual equivocada da el error y la correcta cambia la contraseña), **no** *Secure password change*, que rompe la cuenta del invitado cuando su sesión tiene más de 24 h (trampa 110). ✅ El código ya pide *Contraseña actual* en Datos personales (04-12-2026). Pasos, **en este orden**: (1) 🤖 desplegar el código; (2) 👤 Supabase → *Authentication → Sign In / Providers → Email* (junto a *Secure password change*, que queda apagada): activar *Require current password when updating* (en la API de gestión, `security_update_password_require_current_password`); (3) 👤 en `audazia.dev`, con una cuenta de prueba en la que **ingresaste con contraseña** (no con un enlace del correo, trampa 111): la actual equivocada da *La contraseña actual no es correcta…* y la correcta cambia la contraseña. ✅ (1) desplegado el 04-12-2026 (`70d2725`); (2) el dueño activó la opción el 04-12-2026.
- [x] Captcha con **Cloudflare Turnstile** (D-035), **activo desde el 04-12-2026**: comprobado que Supabase rechaza sin token (`captcha_failed`) y que en `audazia.dev` pasan los cuatro formularios con el widget (invitado, Ingresar, Crear cuenta y la recuperación completa, probados por el dueño); E2E OK (trampa 109); Cloudflare agregado a la política de privacidad (borrador T20). ✅ El código ya envía `captchaToken` en Ingresar, Crear cuenta, *¿Olvidaste tu contraseña?* y el invitado (04-12-2026), apagado sin `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Pasos, **en este orden** (trampa 102): (1) ✅ 04-12-2026: widget *Almacén*, site key `0x4AAAAAAGf5jvWpNQAxnPIH`, probada en local. 👤 Cloudflare → *Turnstile* → *Add widget*, dominio `audazia.dev` (y `localhost` si se quiere probar en local), modo *Managed*; copiar la *Site key* y la *Secret key*. (2) ✅ 04-12-2026: variable en Vercel y desplegado (`101de75`); el widget se monta en `audazia.dev` y entrega token. Tests E2E adaptados (trampa 109). 👤 `NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site key>` en Vercel (Production y Preview) y redesplegar; 🤖 comprueba que el widget se monta. (3) 👤 Supabase → *Authentication → Bot and Abuse Protection → Enable CAPTCHA protection*, proveedor Turnstile, pegar la *Secret key*. (4) 🤖 prueba Ingresar, Crear cuenta, *¿Olvidaste tu contraseña?* y una compra como invitado en `audazia.dev`. (5) 🤖 agregar Cloudflare a la política de privacidad (T20). Protege también si el rate limiting no responde (es fail-open).
- [ ] Todas las tablas nuevas tienen RLS y políticas.
- [x] Rate limiting en login, sesión anónima, cupón, pedidos, reintentos de pago y opiniones, en PostgreSQL (✅ en el código; migración M14 `rate_limits_m14` aplicada el 03-12-2026; usa `SUPABASE_SECRET_KEY`). Probado en `audazia.dev` el 04-12-2026: 10 cupones inexistentes → «no es válido», el 11.º → «Hiciste muchos intentos»; `rate_limits` quedó en 10. Para repetirla: 11 cupones inexistentes seguidos en menos de 10 minutos. Si no bloquea, buscar `[rate-limit]` en los logs (fail-open, D-005).
- [x] La plataforma sobrescribe `x-forwarded-for` (el rate limiting usa esa IP, `clientIp` toma la primera). Probado el 04-12-2026: con la IP real bloqueada, tres peticiones a la acción del cupón con `x-forwarded-for` y `x-real-ip` inventados (203.0.113.x; dos desde el navegador y una con `curl`) recibieron `rate_limited`, y `rate_limits` no creó claves con esas IP. Para repetirla: bloquear la IP con 10 cupones inexistentes y reenviar la acción con otra cabecera; debe seguir bloqueada.
- [x] Confirmación de correo probada con un correo real (enlace → `/auth/confirm` → sesión iniciada). *Site URL* y *Redirect URLs* de Supabase con el dominio real ([autenticación](../02-arquitectura/autenticacion-y-autorizacion.md)). ✅ 25-10-2026 en `audazia.dev`, junto con *¿Olvidaste tu contraseña?*.
- [x] `/api/cron/*` protegido con un secreto (`Authorization: Bearer CRON_SECRET`, 401 sin él). `CRON_SECRET` de producción cargado en Vercel (25-10-2026), distinto del local.
- [x] `npm audit` en 0 (04-12-2026, D-036): `npm audit fix` (sin `--force`) y Next/`eslint-config-next` 16.5.0. Repetirlo justo antes de publicar.
- [x] HTTPS en todo el sitio (Transbank lo exige). ✅ Certificado de Vercel en `audazia.dev` (25-10-2026).
- [x] Hosting: Vercel, proyecto `shop`, dominio `audazia.dev` (25-10-2026; datos en [variables de entorno](variables-de-entorno.md)).
- [ ] Variables de producción completas (ver *Infraestructura*). `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`: no aplica en Vercel (D-041).

## Supabase y base de datos
- [x] **Decidir si producción tiene un proyecto propio.** Decisión del dueño (04-12-2026, D-038): **un solo proyecto**, `nswchmyzgcutyehhuche`, que es el de producción. No se crea otro para desarrollo. Antes de abrir hay que borrar los datos de prueba (abajo). Después de abrir, las pruebas que escriben en la base (E2E de checkout, pedidos y cuentas de prueba) afectan a la tienda real (ver D-038).
- [x] Migraciones aplicadas y documentadas (M1–M14 ✅; M5, los filtros Tipo y Color, el 04-12-2026).
- [ ] **Filtros del catálogo real (M5):** al cargar cada producto, asignarle su tipo (`products.type_id`, un tipo de su misma categoría; la base rechaza uno de otra). Cada color nuevo de las variantes necesita su fila en `colors` (nombre **exacto** como en `attributes.color`, slug y código `#rrggbb`); si falta, el color no aparece en el filtro y su muestra en la Ficha se ve gris. Para agregar o renombrar tipos, editar `product_types`. Después, invalidar la caché (`products` y `category:<slug>`, trampa 47).
- [ ] Seed de prueba **no** cargado en producción (o borrado). Cupones de prueba desactivados.
- [x] Al menos un admin: `lucassalazarc@outlook.com` (`role = 'admin'`, 27-10-2026). El rol de `prueba.fase5@almacen.cl` ya se quitó (T9 ✅, 03-12-2026); se borra con los demás usuarios de prueba.
- [x] M1 y M2 registradas en el historial de migraciones (`orders_checkout_fields_place_order_v2`, 24-10-2026).
- [ ] Respaldos activados y plan de Supabase revisado (límites de Auth, base y almacenamiento).
- [ ] **Borrar los datos de prueba** (decisión del dueño del 25-10-2026: se dejan hasta producción y entonces se borran). Datos al 03-12-2026, iguales que al 28-10-2026: pedidos 1001–1048 (no hay 1037) y 51 usuarios (8 con correo y 43 anónimos). Inventario en el [avance](../08-estado/avance.md#datos-de-prueba-para-borrar-antes-de-producción). Pasos:
  1. Anular con `cancel_order` los que siguen **pagados** (1020, 1021, 1022, 1027, 1028, 1036 y 1038) para devolver el stock. Son pagos de prueba: no hay que reembolsar nada. `cancel_order` no acepta los enviados ni los entregados (1040 `shipped`; 1043, 1044 y 1047 `delivered`): su stock se corrige a mano o al cargar el catálogo real. Ya están anulados o reembolsados el resto (el 1029 y el 1045 reembolsados, el 1030 con su pago devuelto, el 1042 anulado con el pago de Flow sandbox sin reembolsar y su alerta `refund_failed` abierta, el 1046 y el 1048 anulados).
  2. Borrar los pedidos de prueba de `orders`. Caen en cascada `order_items`, `payments`, `payment_alerts`, `order_events` y `coupon_redemptions`; los `inventory_movements` quedan con `order_id` nulo.
  3. Borrar los usuarios de prueba en *Authentication → Users*: **todos salvo la cuenta real del dueño** (`lucassalazarc@outlook.com`). Con correo: `prueba.fase5@almacen.cl`, `almacen.invitado72@`, `almacen.registro72@`, `almacen.invitado73@`, `almacen.asuntos72@`, `almacen.asuntos74@` y `almacen.registro75@mailinator.com`; y los 43 anónimos. La limpieza automática (T18) no basta: solo borra invitados sin pedidos con 30 días sin actividad.
  4. Comprobar que el stock cuadra con el catálogo real y que los cupones quedan con `used_count` correcto. Invalidar la caché de Next después de cargar el catálogo real (trampa 47).

## Pagos
- [ ] **Mientras no haya credenciales de producción, no anunciar el sitio.** Con `WEBPAY_ENV=integration` y `FLOW_API_URL=https://sandbox.flow.cl/api`, cualquiera que use la tarjeta de prueba deja un pedido **pagado** que descuenta stock. Para cerrarlo: *Settings → Deployment Protection* también en producción, o pedirle al agente una página "próximamente".
- [ ] **Webpay:** proceso de validación aprobado por Transbank (piden evidencias de la integración; el agente prepara capturas y logs de los casos de pago) → llave secreta de producción → compra real de $50.
- [ ] **Flow:** cuenta de producción, medios de pago contratados, `apiKey` y `secretKey`, y `timeout` configurado.
- [ ] 🤖 Con las credenciales: cambiar en Vercel `WEBPAY_ENV=production`, `WEBPAY_COMMERCE_CODE`, `WEBPAY_API_KEY`, `FLOW_API_URL=https://www.flow.cl/api`, `FLOW_API_KEY` y `FLOW_SECRET_KEY` (las dos como *sensitive*: hoy `FLOW_API_KEY` está como *encrypted*, T24), y volver a desplegar.
- [ ] `NEXT_PUBLIC_SITE_URL` = el dominio real (queda fija en el build). `urlConfirmation` de Flow probada: ✅ en sandbox desde `audazia.dev` (25-10-2026, pedido 1036); repetirla con las credenciales de producción.
- [x] Probados en integración/sandbox los casos aprobado, rechazado, abortado, timeout (simulado), recarga del retorno, retornos simultáneos, navegador cerrado después de pagar y pago tardío sobre un pedido vencido (25-10-2026). Repetirlos en producción.
- [x] **Vercel Pro.** Hobby no admite uso comercial según los términos de Vercel y solo permite el cron diario (D-021).
  1. ✅ 👤 Pasar a Pro en *Settings → Billing* (04-12-2026).
  2. ✅ 🤖 `"schedule": "*/10 * * * *"` en `vercel.json`, comentario de `src/app/api/cron/expirar-pedidos/route.ts` y D-021 (04-12-2026).
  3. ✅ Desplegado con `d01fed3` (04-12-2026). La primera ejecución (23:20 UTC) escribió los tres logs sin error y borró 35 invitados. Para revisarlo: `get_runtime_logs` con `query: "cron"` y `since: "30m"`.
- [x] **Cron funcionando (T11, 03-12-2026).** En *Settings → Cron Jobs* aparece `/api/cron/expirar-pedidos` y la ejecución responde 200 (no 401). En los logs aparecen `[cron] expirar-pedidos` y `[cron] limpiar-anonimos` (respuesta `{ expire, anonymous }`); solo se escriben después de validar el secreto. La primera ejecución corrió el 26-10-2026 a las 09:00:47 UTC (200); la del 27-10 no aparece (el sitio estaba deshabilitado). Las del 02-12 y del 03-12 (09:00:48 UTC) escribieron los dos logs sin error, así que respondieron 200. Desde el 03-12-2026 (M14) corre además `limpiar-rate-limits` (`purge_rate_limits()`; respuesta `{ expire, anonymous, rateLimits }` y un tercer log `[cron] limpiar-rate-limits`): comprobarlo en la primera ejecución después del deploy. El MCP de Vercel no llega más atrás de unos 2 días. Para volver a revisarlo: `get_runtime_logs` con `query: "cron"` y `since` del día anterior. Para dispararlo a mano: el `CRON_SECRET` no se puede leer desde Vercel; el agente genera uno nuevo, lo carga, redespliega y lo usa en el `curl`.
- [x] Datos bancarios reales de la transferencia en `BANK_*` de `.env.local` y en Vercel (Production y Preview) (25-10-2026, D-024).
- [x] Datos reales del retiro en tienda (25-10-2026): Local Tajamar, Tajamar 223, Departamento 302, Las Condes, en `src/lib/store.ts` y en `place_order` (`store.test.ts` vigila que coincidan).
- [x] Revisar las alertas abiertas de `payment_alerts` (B13, doble pago, reembolsos fallidos) y definir quién las atiende: **las atiende el dueño** (04-12-2026), desde *Necesitan una acción* en `/admin`. La única abierta es la `refund_failed` del 1042 (27-10-2026), de prueba: se va con los datos de prueba.

## Correos
- [x] SMTP propio en Supabase Auth (Resend, 26-10-2026) y dominio verificado `mail.audazia.dev` (SPF, DKIM y DMARC `p=none`, 25-10-2026, D-022).
- [x] Plantillas de los correos de Supabase Auth en español y con el estilo de la tienda (26-10-2026), con enlaces a `/auth/confirm` y `token_hash`.
- [ ] **Llave de Resend de producción.** En Vercel quedó la llave `almacen-local`: si se revoca o se filtra en local, se caen los dos ambientes.
  1. 👤 En Resend → *API Keys*, crear `almacen-produccion` con *Sending access* solo para `mail.audazia.dev`, y cargarla en Vercel (*Settings → Environment Variables*, `RESEND_API_KEY`, Production) para que no pase por el chat.
  2. 🤖 Volver a desplegar y hacer un pedido con transferencia para comprobar que llega el correo.
- [ ] Los correos llegan a la bandeja principal (el 25-10-2026 llegaban a spam en Outlook por ser un dominio nuevo). Cuando los reportes DMARC estén limpios, subir a `p=quarantine`.
- [ ] Buzón real para las respuestas (T8). El código está listo: definir `NEXT_PUBLIC_CONTACT_EMAIL` en Vercel y redesplegar activa el correo de contacto real, `reply_to` y los textos *respóndenos* del diseño. Después, cambiar `hola@almacen.cl` en las plantillas de Supabase Auth (`supabase/templates/`) y pegarlas en el panel.

## Legal y contenido
- [ ] Razón social, RUT y correo de contacto reales (hoy *Almacén SpA · RUT 76.543.210-3 · hola@almacen.cl*, de ejemplo, en `src/lib/store.ts`).
- [ ] Términos y condiciones y política de privacidad publicados (el checkout los enlaza), idealmente revisados por un abogado (Ley del Consumidor, protección de datos). Las páginas `/ayuda/*` existen desde el 03-12-2026 con **borradores del agente** que muestran *Texto en revisión* (T20): al aprobar cada una, quitarle `draft` y poner la fecha.
- [ ] Catálogo real (productos, precios, stock, fotos 4:5) y cupones reales. ✅ BIENVENIDA10 y DESCUENTO5000 desactivados (`is_active = false`, 04-12-2026, decisión del dueño): siguen en la tabla y se pueden reactivar. Ningún código ni test los usa.
- [ ] Emisión de boleta o factura electrónica resuelta (D-012). El pedido ya guarda el tipo de documento y los datos de la factura, pero no se emite nada.

## Infraestructura y monitoreo
- [ ] Variables de producción: credenciales de Webpay y Flow, llave de Resend; cuando el dueño lo apruebe, `BEST_SELLERS_SINCE` (T17). ✅ `ANON_CLEANUP_ENABLED=true` en Production desde el 04-12-2026 (T18, *plain*; desplegado con `ce54742`). ⏳ Falta comprobar el cron del 05-12-2026: `[cron] limpiar-anonimos` con `dryRun: false` y `deleted` > 0, sin errores.
- [x] Región de las funciones (04-12-2026, con el visto bueno del dueño): `"regions": ["pdx1"]` en `vercel.json` (commit `ce54742`), junto a Supabase (`us-west-2`). Antes estaban en `iad1` (Washington). Medido desde Chile con `curl -w "%{time_total}"`, 12 veces: `/buscar?q=<palabra al azar>` (sin caché, consulta la BD) bajó de una mediana de **1,25 s a ~0,66 s**. La Ficha casi no cambia (0,71 s → 0,62–0,73 s) porque sale del caché (`X-Vercel-Cache: HIT`); su TTFB no sirve para medir la región.
- [x] `NEXT_PUBLIC_SITE_URL` solo en Production (04-12-2026, D-040): un preview usa su propia URL (`VERCEL_URL`). Para probar pagos en un preview hace falta un *Protection Bypass* (trampa 116).
- [ ] Monitoreo: la portada `https://audazia.dev` en un servicio de uptime; revisar *Observability* de Vercel (errores de las funciones) después de las primeras compras.

## Calidad
- [ ] `npm run build` (borrando `.next`), `npm run lint` y `npm run test:run` sin errores.
- [x] Tests E2E con Playwright (04-12-2026): `npm run build` y `npm run test:e2e`. Correrlos otra vez antes de abrir (crean y anulan 8 pedidos; si producción tiene su propia base, apuntarlos a la de pruebas).
- [ ] Accesibilidad: teclado, foco, contraste en claro y oscuro, lectores de pantalla en el precio, el pago rechazado y los errores.
- [ ] `lang="es-CL"`, metadata y Open Graph por página.
- [ ] Imágenes 4:5 optimizadas con `next/image` (`remotePatterns` hacia Storage). Hoy el catálogo usa `<img>` porque los placeholders son SVG (D-015); se cambia cuando estén las fotos reales.
- [x] Página 404 (fase 3) y `error.tsx` por grupo de rutas más `global-error.tsx` (04-12-2026, D-034). Los textos son propuestas del agente.
- [x] Revisión visual de todas las pantallas en claro y oscuro, a 1280 y 390 px (04-12-2026, ver el [avance](../08-estado/avance.md)). Repetirla cuando estén las fotos reales.
- [ ] Revisión de los correos que recibe el cliente (en maildrop.cc, trampa 80).

## Verificación final
- [ ] Compra real con Webpay ($50) y anularla o reembolsarla.
- [ ] Compra real con Flow y una transferencia confirmada desde la administración.
- [ ] Casos de pago en producción: aprobado, rechazado, abortado, timeout, recarga del retorno y pago tardío.
- [ ] Compra como invitado y con cuenta, en escritorio y en un celular real.
