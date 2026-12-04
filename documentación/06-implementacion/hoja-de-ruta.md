---
title: "Hoja de ruta de implementación"
description: "Orden recomendado para construir la tienda (fases 0 a 8), con las dependencias entre tareas, la guía de cada una y su criterio de terminado; las tareas del dueño, lo que falta para pasar a producción y las mejoras para después."
keywords: ["hoja de ruta", "roadmap", "plan", "fases", "orden", "tareas", "dependencias", "próximos pasos", "backlog", "producción", "tareas del dueño", "pendientes", "mejoras"]
related: ["08-estado/avance.md", "02-arquitectura/decisiones.md", "07-referencia/brechas-diseno-vs-datos.md", "07-referencia/checklist-produccion.md", "04-diseno/textos-propuestos.md"]
source: ["avance-del-proyecto.md (original, en git) §6", "diseno-almacen.md (original, en git) §6", "análisis de la documentación (2026-10-23)"]
estado: "vigente"
---

# Hoja de ruta

> **Úsalo cuando:** te piden "seguir con el proyecto" o "implementar X" y necesitas saber qué va antes. Marca el avance en [08-estado/avance.md](../08-estado/avance.md).

Cada fase depende de las anteriores, salvo cuando se indica otra cosa.

## Fase 0 · Base del proyecto
| Tarea | Guía | Terminado cuando |
|---|---|---|
| `layout.tsx`: `lang="es-CL"`, metadata de Almacén, fuentes Bricolage Grotesque + Instrument Sans con `next/font/google` | [portar-design-system.md](portar-design-system.md) | `npm run build` pasa y la página muestra las fuentes nuevas |
| Tokens en `globals.css` (claro y oscuro) | [04-diseno/tokens.md](../04-diseno/tokens.md) | No quedan `--background`/`--foreground` de la plantilla |
| Quitar la plantilla (`page.tsx`, `page.module.css`, SVG de `public/`) | — | |
| Corregir `.gitignore` para versionar `.env.example` (`!.env.example`) | [07-referencia/variables-de-entorno.md](../07-referencia/variables-de-entorno.md) | |
| `src/lib/format/` (CLP, RUT, teléfono, fechas) | [05-dominio/formatos-chile.md](../05-dominio/formatos-chile.md) | Casos de prueba del documento OK |

## Fase 1 · Base de datos y Supabase
| Tarea | Guía | Terminado cuando |
|---|---|---|
| Verificar o aplicar el esquema en el proyecto `nswchmyzgcutyehhuche` | [03-base-de-datos/migraciones-y-seed.md](../03-base-de-datos/migraciones-y-seed.md) | `list_tables` muestra las 17 tablas y los advisors no tienen errores |
| Seed de Almacén (categorías del diseño) | ídem (M6) | Inicio y Listado con datos coherentes |
| Instalar `@supabase/supabase-js` + `@supabase/ssr` y crear los 3 clientes | [integrar-supabase.md](integrar-supabase.md) | `/` lee categorías desde Supabase |
| Tipos generados en `src/types/database.ts` | ídem | |
| `src/proxy.ts` (refresco de la sesión) | ídem | |

## Fase 2 · Design system
| Tarea | Guía |
|---|---|
| Portar los 15 componentes + `Select` a `src/components/ui/` | [portar-design-system.md](portar-design-system.md) |
| Header, Footer, layouts `(tienda)` y `(checkout)` | [04-diseno/templates.md](../04-diseno/templates.md#piezas-globales) |

Se puede hacer **en paralelo** con la fase 1.

## Fase 3 · Catálogo
| Tarea | Guía |
|---|---|
| Inicio, Listado (filtros, orden, paginación), Ficha, Búsqueda, Sin resultados, 404 | [catalogo-y-busqueda.md](catalogo-y-busqueda.md) |
| Caché con tags | [02-arquitectura/renderizado-y-cache.md](../02-arquitectura/renderizado-y-cache.md) |

### Pendientes del catálogo sin fase fija
Se hacen cuando se cumple su condición. Ninguno bloquea la compra. También están en la [fase 8](#fase-8--pasar-a-producción-), con el resto de lo que falta para publicar.

| Tarea | Se hace cuando… | Referencia |
|---|---|---|
| Filtros **Tipo** y **Color** del Listado: migración M5 (colores y tipo en `product_catalog`) + chips | El dueño define la lista de tipos por categoría (por ejemplo, Cerámica: Tazas, Platos, Fuentes, Floreros) | B17 · [migraciones](../03-base-de-datos/migraciones-y-seed.md) |
| `next/image` en `ProductCard`, galería de la Ficha y categorías del Inicio + `images.remotePatterns` hacia Storage | El dueño sube las fotos reales al bucket `product-images`. **Obligatorio antes de producción** | D-015 · [checklist](../07-referencia/checklist-produccion.md) |

## Fase 4 · Carro
| Tarea | Guía |
|---|---|
| Nueva forma de `CartItem` + `setQuantity` + `version` | [carro.md](carro.md) |
| Drawer, página Carro y Carro vacío | ídem |
| Cupón: migración M3 (`validate_coupon`) + *Aplicar cupón* | ídem |

✅ Terminada el 2026-10-24. Queda para la fase 5: `syncCart` antes de `place_order` y la fusión al iniciar sesión (D-018).

## Fase 5 · Cuenta y checkout ✅ (2026-10-24; fecha en la Ficha 2026-10-25)
| Tarea | Guía |
|---|---|
| `syncCart` (obligatorio antes de `place_order`) + fusión del carro al iniciar sesión (D-018) | [02-arquitectura/estado-del-cliente.md](../02-arquitectura/estado-del-cliente.md#sincronización-con-la-base-de-datos-fase-5) |
| Ingresar / Crear cuenta / sesión anónima (D-008) | [02-arquitectura/autenticacion-y-autorizacion.md](../02-arquitectura/autenticacion-y-autorizacion.md) |
| Migraciones M1 + M2 (campos del pedido, despacho, redondeo, `expires_at`) | [03-base-de-datos/migraciones-y-seed.md](../03-base-de-datos/migraciones-y-seed.md) |
| Checkout en 3 pasos + validaciones + `place_order` | [checkout-y-pedidos.md](checkout-y-pedidos.md) |
| ✅ Fecha de entrega concreta en la Ficha (*Llega el martes 27 de octubre a Providencia*) con la comuna guardada en una cookie (checkout o selector de la Ficha), 25-10-2026 | B35 · [reglas de negocio](../05-dominio/reglas-de-negocio.md#despacho) |

## Fase 6 · Pagos ✅ (2026-10-25)
| Tarea | Guía |
|---|---|
| ✅ Webpay Plus: create → retorno → commit → resultado | [pagos-webpay-plus.md](pagos-webpay-plus.md) |
| ✅ Flow: create → confirmación → retorno → resultado (sin túnel en local, D-024) | [pagos-flow.md](pagos-flow.md) |
| ✅ Transferencia + cron de vencimiento (M4, Vercel Cron, D-021) | [pago-transferencia.md](pago-transferencia.md) |
| ✅ Confirmación, Pago rechazado, Flow no completado, Transferencia pendiente (+ confirmando, vencido, reembolsado) | [04-diseno/estados-y-mensajes.md](../04-diseno/estados-y-mensajes.md) |
| ✅ Lock de confirmación en la BD para el commit (`claim_payment`, D-005) | [03-base-de-datos/funciones-y-triggers.md](../03-base-de-datos/funciones-y-triggers.md#intentos-de-pago-fase-6-migración-payments_attempts_m4) |
| ✅ Reintentar / cambiar de medio sobre el mismo pedido; B13 con reembolso + alerta (D-020) | [checkout-y-pedidos.md](checkout-y-pedidos.md) |
| ✅ Fuera de la fase: túnel o despliegue para `urlConfirmation` (probada en `audazia.dev`, 25-10-2026) y confirmación manual de transferencias (administración, 7.4) | — |

## Fase 7 · Postcompra y operación ✅ (terminada el 28-10-2026)

Subetapas 7.0 a 7.8, cada una con su decisión (D-025 a D-033) en [decisiones](../02-arquitectura/decisiones.md) y su verificación en el [avance](../08-estado/avance.md). Los textos sin diseño que propuso el agente están en [textos propuestos](../04-diseno/textos-propuestos.md).

| Tarea | Notas |
|---|---|
| ✅ Base: historial del pedido (`order_events`), motivo de anulación, estados y acceso de administración | 7.0 (D-025, M8) |
| ✅ Mis pedidos, Detalle de pedido | 7.1 (D-026) |
| ✅ Convertir al invitado en cuenta desde la Confirmación; *Ver estado del pedido* | 7.2 (D-027, B38) |
| ✅ Correos transaccionales: confirmación, despacho y anulación | 7.3 (D-028). Resend (D-022) desde `mail.audazia.dev` |
| ✅ Administración: pedidos, confirmar transferencias y alertas de pago | 7.4 (D-029, M9). Falta la administración del catálogo, que no tiene diseño (ver *Mejoras para después*) |
| ✅ Direcciones, Favoritos, Datos personales | 7.5 (D-030, M10): `profiles.rut` y `newsletter_opt_in_at` |
| ✅ Reseñas | 7.6 (D-031, M11, B36): solo con el pedido entregado y sin invitados; firma *Nombre · Comuna* |
| ✅ *Los más vendidos* en el Inicio | 7.7 (D-032, M12, B34). Se activa con `BEST_SELLERS_SINCE` al lanzar (T17) |
| ✅ Redirección optimista de `/cuenta/*` y limpieza de invitados | 7.8 (D-033, M13). Solo borra con `ANON_CLEANUP_ENABLED=true` (T18) |
| ⏳ Boleta/factura electrónica | **Sin proveedor** (D-012). Pasa a la fase 8 |

## Fase 8 · Pasar a producción ⏳

Todo lo que falta para abrir la tienda, por bloque. Los pasos detallados están en el [checklist de producción](../07-referencia/checklist-produccion.md); cuando cierres algo, márcalo aquí y allá, y anótalo en el [avance](../08-estado/avance.md).

**Quién:** 👤 el dueño · 🤖 el agente · 👥 los dos. **Prioridad:** 🔴 sin esto no se puede publicar · 🟠 importante · 🟢 mejora, puede ir después.

**Orden mínimo:** páginas legales y de ayuda → datos reales → proveedores en producción → Supabase y servidor de producción → verificación con una compra real.

**Estado del sitio (03-12-2026):** `audazia.dev` con la 7.8 desplegada (commit `b24396d`). Pagos en integración/sandbox, base de Supabase compartida entre desarrollo y producción, rate limiting en la BD (M14, 03-12-2026), cron diario (Hobby). Datos de prueba sin cambios desde el 28-10-2026: 51 usuarios (8 con correo y 43 anónimos), pedidos 1001–1048 (no hay 1037; el próximo es el 1049), 0 reseñas. Mientras no haya credenciales de producción, **no anuncies el sitio**: cualquiera puede "comprar" con la tarjeta de prueba y descontar stock.

### Tareas del dueño

Siguen la numeración de la fase 7 (T1–T7 y T15 ✅; T13, T16 y T19 eran solo avisos de contraseñas cambiadas, que no se anotan).

| # | Qué | Quién | Prioridad | Estado |
|---|---|---|---|---|
| T11 | ✅ **El cron diario corre con 200** (verificado el 03-12-2026 con el MCP de Vercel). Las ejecuciones del 02-12 y del 03-12 (09:00:48 UTC, producción, `iad1`) escribieron los dos logs sin error: `[cron] expirar-pedidos { checked: 0, … }` y `[cron] limpiar-anonimos { checked: 35, deleted: 0, dryRun: true }`. La ruta solo escribe esos logs después de validar el secreto, y sin errores responde 200. Los logs de Vercel no guardan el código HTTP, y el MCP no llega más atrás de unos 2 días, así que no se revisaron los días entre el 29-10 y el 01-12 | 👥 | 🔴 | ✅ |
| T8 | **Buzón real** para las respuestas de los correos (por ejemplo `hola@` en tu dominio). El cliente con una transferencia anulada manda ahí sus datos bancarios (decisión 5). Hoy `hola@almacen.cl` es de ejemplo. **El código ya está listo (03-12-2026):** cuando tengas el buzón, define `NEXT_PUBLIC_CONTACT_EMAIL` en Vercel (Production y Preview) y en `.env.local`, y redespliega. Con eso cambia el correo de contacto en todo el sitio, los correos llevan `reply_to` y vuelven a los textos del diseño (*respóndenos*, *responde este correo o escríbenos a …*). Después, 🤖: el correo en las plantillas de Supabase Auth (`supabase/templates/`, pegarlas otra vez en el panel) | 👤 | 🔴 (junto con el contacto real del bloque *Datos del negocio*) | ⏳ |
| T9 | ✅ Rol `admin` quitado a `prueba.fase5@almacen.cl` (03-12-2026, con el visto bueno del dueño). Queda un solo admin: `lucassalazarc@outlook.com` | 🤖 | 🔴 antes de producción | ✅ |
| T10 | Revisar los [textos propuestos de la 7.4](../04-diseno/textos-propuestos.md#74--administración) (administración: motivos de anulación para el cliente, *Esperando el pago*, *Devuelve el pago*, correo de una transferencia anulada que pide los datos bancarios, avisos *Listo: …*) | 👤 | — (quedan así si no dices nada) | ⏳ |
| T12 | Revisar los [textos y propuestas de la 7.5](../04-diseno/textos-propuestos.md#75--direcciones-favoritos-y-datos-personales) (estado vacío y avisos de Direcciones, tope de 10, confirmar al eliminar, favorito pendiente que se guarda al ingresar, *Deshacer*, sin *Te avisamos si baja de precio*, precarga del nombre y el teléfono en el checkout) | 👤 | — | ⏳ |
| T14 | Revisar los [textos y propuestas de la 7.6](../04-diseno/textos-propuestos.md#76--reseñas) (invitado, sin pedido entregado, editar la propia, *Tu nombre*, firma fija, sin opiniones, sin *Ver las N opiniones*) | 👤 | — | ⏳ |
| T17 | Al lanzar: `BEST_SELLERS_SINCE` con la fecha de lanzamiento (por ejemplo `2026-11-15T00:00:00-03:00`) en Vercel → *Settings → Environment Variables* → Production, y redesplegar (sin ella, *Destacados*). Revisar las [propuestas de la 7.7](../04-diseno/textos-propuestos.md#77--los-más-vendidos) (ventana de 90 días, solo con stock, *Destacados* entero con 0 a 3 vendidos, empate por la venta más reciente) | 👤 | 🟢 | ⏳ |
| T20 | **Revisar los borradores de Ayuda** (03-12-2026): las 7 páginas `/ayuda/*` las escribió el agente con las reglas de la tienda y muestran *Texto en revisión*. Las decisiones que tomó por ti están en [textos propuestos](../04-diseno/textos-propuestos.md#fase-8--páginas-de-ayuda). Términos y privacidad, además, con un abogado. Cuando apruebes una página, 🤖 le quita el aviso y pone la fecha | 👤 | 🔴 (términos y privacidad) | ⏳ |
| T18 | **Activar la limpieza de invitados.** Hoy no borra nada (sin `ANON_CLEANUP_ENABLED` solo cuenta). Después de ver un par de logs `[cron] limpiar-anonimos { checked, deleted: 0, dryRun: true }`, define `ANON_CLEANUP_ENABLED=true` en Vercel → Production y redespliega. Desde ahí borra cada día hasta 500 invitados sin pedidos con 30 días sin actividad. Los logs ya existen: el 02-12 y el 03-12 contó 35 candidatos (`checked: 35, deleted: 0, dryRun: true`). Revisar las [propuestas de la 7.8](../04-diseno/textos-propuestos.md#78--proxy-de-cuenta-y-limpieza-de-invitados) | 👤 | 🟢 | ⏳ |
| 7c | Suscripción del footer (B21): recomendación, dejarla deshabilitada hasta tener un proveedor de newsletter. No bloquea nada | 👤 | 🟢 | ⏳ |
| T21 | **Nombre *Audazia* en Supabase** (04-12-2026): en *Authentication → SMTP Settings*, *Sender name* = `Audazia`; en *Authentication → Emails → Templates*, volver a pegar los seis cuerpos de `supabase/templates/` y el asunto *Te invitamos a Audazia*. El remitente y el logo de la web y de los correos de pedidos ya cambiaron (se ven en producción al redesplegar) | 👤 | 🔴 antes de producción | ⏳ |
| T22 | **Razón social y correo de contacto:** el pie sigue con *Almacén SpA*, RUT 76.543.210-3 y `hola@almacen.cl` (datos de ejemplo del diseño). Dime los reales para cambiarlos en `STORE` y en las plantillas | 👤 | 🔴 antes de producción | ⏳ |

### Desarrollo (🤖)

| Qué | Prioridad |
|---|---|
| ✅ **Páginas de ayuda y legales** (03-12-2026): las 7 que enlaza el footer (`despacho`, `cambios-y-devoluciones`, `preguntas-frecuentes`, `terminos`, `privacidad`, `contacto`, `nosotros`) con el template Contenido; `/ayuda` lleva a Preguntas frecuentes. Textos en borrador hasta T20. *Necesito ayuda con este pedido* sigue con el `mailto:` (lleva el número de pedido en el asunto) | 🔴 |
| ✅ `reply_to` y textos *respóndenos* en los correos (03-12-2026): se activan solos con `NEXT_PUBLIC_CONTACT_EMAIL` (T8) | 🔴 |
| Si se cierra el sitio mientras tanto: página "próximamente" (o el dueño activa *Deployment Protection* también en producción). El dueño decidió dejarlo abierto (03-12-2026) | — (descartado por ahora) |
| ✅ Captcha (04-12-2026, D-035): Turnstile en Ingresar, Crear cuenta, *¿Olvidaste tu contraseña?* y el invitado (Supabase también exige el token al ingresar y al recuperar la contraseña, trampa 102). **Activo en producción desde el 04-12-2026** (widget *Almacén*, Supabase con la *Secret key*); tests E2E adaptados (trampa 109). Pasos en el [checklist](../07-referencia/checklist-produccion.md) | 🟠 |
| ✅ `error.tsx` por grupo de rutas (tienda, checkout, administración) y `global-error.tsx`, con `Notice danger`, el código del error e *Intentar de nuevo* (04-12-2026, D-034). Textos propuestos | 🟠 |
| ✅ **Tests E2E** con Playwright (04-12-2026): `e2e/`, `npm run test:e2e`; catálogo, carro, acceso y checkout de invitado con transferencia, Flow sandbox y Webpay anulado, a 1280 y 390 px. 31 pasan y 1 se omite a propósito. Crean y anulan pedidos en la BD compartida ([entorno local](../01-fundamentos/entorno-local.md#tests-e2e-playwright)). Además, 329 tests unitarios | 🟠 |
| `next/image` con las fotos reales (`remotePatterns` hacia Storage, D-015) cuando el dueño suba las fotos. Revisado el 04-12-2026: el bucket está vacío y las 12 imágenes del catálogo siguen siendo de `placehold.co` | 🟠 (espera las fotos) |
| ✅ `npm audit` en 0 (04-12-2026, D-036): eran 9 (1 crítica de desarrollo y 7 avisos de Next 16.4.2); `npm audit fix` y Next 16.5.0, con el visto bueno del dueño | 🟠 |
| Región de las funciones: **no coinciden** (04-12-2026). Vercel en `iad1` (Washington) y Supabase en `us-west-2` (Oregón): mover las funciones a `pdx1` (Portland) y medir la Ficha antes y después. El dueño lo dejó para más adelante | 🟠 (pendiente, decisión del dueño) |
| `NEXT_PUBLIC_SITE_URL` de Preview apunta a producción ([variables](../07-referencia/variables-de-entorno.md)) | 🟢 |
| Filtros **Tipo** y **Color** del Listado (M5, B17, B20, B33): esperan que el dueño defina los tipos de producto | 🟢 |
| Feriados de **2028** en `src/lib/chile/business-days.ts` antes de diciembre de 2027, y después cada año; si se quieren, los regionales (Arica 7 de junio, Chillán 20 de agosto) | 🟢 |
| Revisión de accesibilidad (teclado, foco, contraste en claro y oscuro, lectores de pantalla) y metadata/Open Graph por página | 🟢 |

### Datos del negocio (👤)

| Qué | Prioridad |
|---|---|
| **Razón social, RUT y correo de contacto reales** (hoy *Almacén SpA · 76.543.210-3 · hola@almacen.cl*, de ejemplo, en `src/lib/store.ts`) | 🔴 |
| **Términos y condiciones** y **política de privacidad**: hay borradores del agente en `/ayuda/terminos` y `/ayuda/privacidad` (T20); falta tu revisión, idealmente con un abogado (Ley 19.496 del Consumidor; Ley 19.628 y su reforma, la Ley 21.719), y el domicilio legal de la empresa | 🔴 |
| **Catálogo real:** productos, precios, stock y fotos 4:5 | 🔴 |
| **Cupones reales** (desactivar o borrar BIENVENIDA10 y DESCUENTO5000) | 🔴 |
| Textos de *Despacho y plazos* y del contacto: borradores en `/ayuda/*` (T20) | 🟠 |
| Tipos de producto para los filtros del Listado | 🟠 |
| Confirmar las reglas propuestas: express en todas las comunas de la RM (también las rurales), retiro desde el día hábil siguiente | 🟢 |

### Proveedores y cuentas (👤)

| Qué | Prioridad |
|---|---|
| **Transbank:** contrato, código de comercio de producción, validación aprobada (piden evidencias de la integración: el agente las prepara), llave secreta y una compra real de prueba | 🔴 |
| **Flow:** cuenta de producción, medios de pago, `apiKey` y `secretKey` | 🔴 |
| **Boleta y factura electrónica:** proveedor autorizado por el SII (D-012). *Descargar boleta* sigue oculto | 🔴 |
| Llave `almacen-produccion` de **Resend** en Vercel (hoy la local) y revisar si los correos caen en spam | 🔴 |
| **Vercel Pro:** Hobby no admite uso comercial según los términos de Vercel, y con Pro el cron vuelve a cada 10 min (D-021) | 🔴 |
| Integración con Starken para el seguimiento (hoy el código se escribe a mano) | 🟢 |

### Supabase

| Qué | Quién | Prioridad |
|---|---|---|
| **Base de datos compartida:** decidir si producción tiene un proyecto propio (opción a: proyecto nuevo con las migraciones y el catálogo real; opción b: seguir con uno solo, limpiarlo y dejar de probar contra él o usar ramas) | 👥 | 🔴 |
| **Borrar los usuarios y pedidos de prueba** (pasos en el checklist, *Base de datos*) | 👥 | 🔴 |
| Activar **Leaked password protection** | 👤 | 🔴 |
| **Respaldos** y revisar el plan de Supabase (límites de Auth, base y almacenamiento) | 👤 | 🔴 |
| ✅ **Require current password when updating** activa desde el 04-12-2026 (D-037), en vez de *Secure password change*, que rompe la cuenta del invitado con una sesión de más de 24 h. Datos personales pide *Contraseña actual* (`70d2725`); probado por el dueño en `audazia.dev`: la actual equivocada da el error y la correcta cambia la contraseña | 👥 | 🟠 |
| ✅ **Captcha** con Turnstile: activo desde el 04-12-2026 (D-035). Widget, variable en Vercel, *Secret key* en Supabase, prueba en `audazia.dev` y Cloudflare en la política de privacidad | 👥 | 🟠 |

### Infraestructura (👥)

| Qué | Prioridad |
|---|---|
| **Variables de producción que faltan:** credenciales de producción de Webpay y Flow, llave de Resend de producción; cuando las apruebes, `BEST_SELLERS_SINCE` (T17) y `ANON_CLEANUP_ENABLED` (T18) | 🔴 |
| ✅ La plataforma **sobrescribe `x-forwarded-for`** (el rate limiting usa esa IP): comprobado en producción el 04-12-2026 ([checklist](../07-referencia/checklist-produccion.md)) | 🔴 |
| **Cron:** ✅ corre a diario con 200 (T11, 03-12-2026); con Pro, volver a cada 10 min. Mientras siga en Hobby, un pedido abandonado retiene stock hasta ~24 h | 🔴 |
| **Pagos en sandbox sobre un sitio público:** no anunciar el sitio hasta tener las credenciales de producción | 🔴 |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` fija si hay más de una instancia | 🟠 |
| **Monitoreo:** revisar *Observability* de Vercel después de las primeras compras (y, si se quiere, un servicio de uptime sobre la página de inicio) | 🟠 |
| `get_advisors` (seguridad y rendimiento) justo antes de publicar | 🟠 |

### Verificación final (antes de abrir)

| Qué | Quién | Prioridad |
|---|---|---|
| `npm run build` (borrando `.next`), `npm run lint` y `npm run test:run` sin errores | 🤖 | 🔴 |
| **Compra real con Webpay** (Transbank pide una de $50) y anularla o reembolsarla | 👥 | 🔴 |
| **Compra real con Flow** (con la `urlConfirmation` de producción) y una **transferencia** confirmada desde la administración | 👥 | 🔴 |
| Casos de pago en producción: aprobado, rechazado, abortado, timeout, recarga del retorno y pago tardío (✅ en integración/sandbox) | 🤖 | 🔴 |
| Compra como invitado y con cuenta, en escritorio y en un celular real; un correo de transferencia llega con la llave de producción | 👥 | 🔴 |
| Rate limiting en producción (M14): el cupón inexistente número 11 en 10 minutos queda bloqueado | 🤖 | 🔴 |
| Seed de prueba fuera de la base de producción y caché de Next invalidada después de cargar el catálogo real (trampa 47) | 🤖 | 🔴 |
| Revisar las alertas abiertas de `payment_alerts` (hoy la `refund_failed` del 1042) y definir quién las atiende | 👤 | 🟠 |
| Revisión visual de todas las pantallas en claro y oscuro, a 1280 y 390 px | 👥 | 🟠 |
| Revisar los correos que recibe el cliente (confirmación, transferencia, despacho, anulación, confirmación de cuenta; sin buzón propio, en maildrop.cc, trampa 80) | 👤 | 🟠 |
| ✅ Opinar como invitado **con** un pedido pagado (04-12-2026, pedido 1077): crear la cuenta desde el modal → confirmar el correo → *Puedes opinar cuando recibas este producto* → entregado → opinión publicada con *Prueba · Providencia* y *Compra verificada*. Reseña borrada al terminar ([avance](../08-estado/avance.md)) | 🤖 | 🟢 |

## Mejoras para después (sin fase)

Se hacen cuando se cumple su condición o cuando el dueño las pida. Ninguna bloquea la publicación.

| Qué | Condición o notas | De dónde |
|---|---|---|
| Administración del catálogo (productos, stock, cupones) y lista de pedidos en móvil | Sin diseño | 7.4, D-029 |
| Una alerta `refund_failed` no se cierra sola cuando el reintento sale bien (la cierra el admin) | — | 7.4, D-029 |
| La lista de pedidos de la administración trae todos y cuenta en la app | Con miles de pedidos, contar en la BD | 7.4, D-029 |
| Reintentar el reembolso del 1042 si Flow sandbox repone fondos (trampa 84) | Solo datos de prueba | 7.4 |
| Correo al marcar *Ya devolví el dinero* (sería el de anulación con *Te lo devolvimos por transferencia bancaria.*) | Si el dueño lo pide | 7.4, D-029 |
| Frase *Si no vas a estar…* del correo de despacho, por transportista | Si el dueño da el texto | 7.3, D-028 |
| Fecha en el paso *Preparado* del seguimiento (exponer al cliente la fecha del evento `processing`) | — | 7.1 |
| El checkout precarga una sola dirección; elegir entre varias | Sin diseño | 7.5, D-030 |
| Cerrar las otras sesiones al instante al cambiar la contraseña (hoy caen al renovar el token, ≤ 1 h, trampa 86): verificar con `getUser()` en las rutas sensibles | — | 7.5 |
| Favorito pendiente al crear una cuenta nueva (con la confirmación de correo se pierde; se podría llevar en el enlace) | — | 7.5, D-030 |
| Aviso *Te avisamos si baja de precio o se agota* en Favoritos | Necesita proveedor de correo (como 7c) | 7.5 |
| Newsletter: leer `profiles.newsletter_opt_in_at` y poner el enlace para darse de baja en cada envío | Cuando haya proveedor (7c) | 7.5, B21 |
| Moderar opiniones sin entrar a Supabase (hoy `is_published = false` a mano e invalidar `reviews:<productId>` y `products`, por ejemplo con `invalidate_by_tags`) | — | 7.6, D-031 |
| *Ver todas las opiniones* (paginación) con más de 10 por producto; responder una opinión | Sin diseño | 7.6, D-031 |
| Orden *Más vendidos* en el Listado (necesita una vista o función con las unidades por producto) | Cuando haya ventas reales | 7.7, D-032 |
| Ranking al instante después de un pago: invalidar un tag propio (`best-sellers`), no `products` | — | 7.7, D-032 |
| El Detalle de pedido y `/admin/*` consultan la BD también en cada prefetch (el proxy no ve la cabecera `rsc`, trampa 95): bajar el `prefetch` de las tarjetas de Mis pedidos, o aceptar el 200 en las navegaciones | Con mucho tráfico | 7.8, D-033 |
| Más de 500 invitados por día para borrar: subir el tope (la función acepta hasta 1000) o pasar a Pro y correr el cron más seguido | Si pasa | 7.8, D-033 |
| Aviso para el invitado en Ingresar (*Para ver tu cuenta, ingresa o crea una*) | Si el dueño lo pide | 7.8 |
| *Pago no completado en Flow*, versión móvil | Sin diseño ([templates](../04-diseno/templates.md)) | Diseño |
