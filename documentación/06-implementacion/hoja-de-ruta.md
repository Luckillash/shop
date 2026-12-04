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
| ✅ Filtros **Tipo** y **Color** del Listado (04-12-2026, D-039): migración M5 + chips. Tipos aprobados por el dueño | — | B17 · [migraciones](../03-base-de-datos/migraciones-y-seed.md) |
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

### Lo que le queda al dueño, de lo más rápido a lo más lento (04-12-2026)

Resumen de las filas 👤 y 👥 abiertas de las tablas de abajo, que tienen el detalle. Los trámites lentos (bloques 3 y 4: Transbank, boleta, Flow y el abogado) conviene **empezarlos ya**, aunque vayan al final, porque casi todo su tiempo es esperar a terceros. Cerrados el 04-12-2026: Vercel Pro, región `pdx1`, limpieza de invitados (T18), suscripción del footer (7c), reglas de despacho, cupones de prueba desactivados, alertas de pago (las atiende el dueño) y *Leaked password protection*.

| Bloque | Tareas |
|---|---|
| **2 · Una sentada** (30 min a 2 h cada una) | T23 (textos de metadata y accesibilidad; la frase del hero depende del catálogo) · T10, T12 y T14 (textos de 7.4, 7.5 y 7.6; quedan así si no dices nada) · propuestas de la 7.7 (T17; la variable va al lanzar) · revisar los correos que recibe el cliente, ahora en `tecnologiaslusar@outlook.com` · plan de Supabase y respaldos · Vercel Pro (🤖 luego deja el cron cada 10 min) · llave `almacen-produccion` de Resend en Vercel y revisión de spam · *(opcional)* servicio de uptime sobre la portada |
| **3 · Días** | T20 (aprobar las 7 páginas de Ayuda; Términos y Privacidad con un abogado) · Flow en producción y T24 (`FLOW_API_KEY` y `FLOW_SECRET_KEY` como *sensitive*) · catálogo real con tipo y color por producto y fotos 4:5 en `product-images` (🤖 luego `next/image`) · cupones reales, si los hay (código, descuento y condiciones; 🤖 los crea) |
| **4 · Semanas** (dependen de terceros) | Transbank: contrato, código de comercio y validación (🤖 prepara las evidencias) · proveedor de boleta y factura electrónica (D-012; 🤖 luego integra) · *(🟢)* Starken para el seguimiento |
| **5 · Al final, antes de abrir** | Visto bueno para borrar los datos de prueba · compras reales (Webpay de $50, Flow, transferencia; invitado y con cuenta; escritorio y celular real) · revisión visual con las fotos reales, también en un celular · T17 el día del lanzamiento |

**Pendiente del agente:** 🤖 después del push del cron cada 10 min (Vercel Pro, 04-12-2026): en *Settings → Cron Jobs* debe figurar `*/10 * * * *`, y en los logs (`get_runtime_logs` con `query: "cron"` y `since: "30m"`) deben aparecer los tres trabajos sin errores. La primera ejecución borra de verdad a los invitados candidatos (`[cron] limpiar-anonimos` con `dryRun: false` y `deleted` mayor que 0; había 35 el 03-12); las siguientes, 0. Si falla, quitar `ANON_CLEANUP_ENABLED` en Vercel y redesplegar.

**Estado del sitio (04-12-2026):** `audazia.dev` con el commit `2a6da81` desplegado (*Varios*: metadata y Open Graph, `robots.txt` y `sitemap.xml`, accesibilidad, feriados de 2028 y la URL pública de los previews; antes, `aeb6e34` con Audazia, captcha, E2E y filtros Tipo y Color). Pagos en integración/sandbox, base de Supabase compartida entre desarrollo y producción, rate limiting en la BD (M14, 03-12-2026), plan Pro (04-12-2026) con el cron cada 10 min en `vercel.json`, pendiente del push. Datos de prueba al 04-12-2026: 72 usuarios (9 con correo y 63 anónimos), pedidos 1001–1085 (no hay 1005, 1006 ni 1037; el próximo es el 1086), 0 reseñas; detalle en el [avance](../08-estado/avance.md#datos-de-prueba-para-borrar-antes-de-producción). En la administración, *Necesitan una acción* muestra pedidos de prueba: los pagados en Flow sandbox y anulados piden *Devolver el pago* (1053, 1056, 1059, 1063, 1067, 1071, 1081 y 1085; trampa 84) y no son de clientes. Mientras no haya credenciales de producción, **no anuncies el sitio**: cualquiera puede "comprar" con la tarjeta de prueba y descontar stock. Comprobado en producción después del despliegue de `2a6da81`: `robots.txt` y `sitemap.xml` (26 URL) con `https://audazia.dev`, `/opengraph-image` en PNG, títulos con *· Audazia*, canónica de `/categorias/ceramica?orden=…` sin parámetros, `noindex, nofollow` en `/carro` y `noindex, follow` en `/buscar`, *Ir al contenido* en el Inicio, y sin errores de runtime en Vercel.

### Tareas del dueño

Siguen la numeración de la fase 7 (T1–T7 y T15 ✅; T13, T16 y T19 eran solo avisos de contraseñas cambiadas, que no se anotan).

| # | Qué | Quién | Prioridad | Estado |
|---|---|---|---|---|
| T11 | ✅ **El cron diario corre con 200** (verificado el 03-12-2026 con el MCP de Vercel). Las ejecuciones del 02-12 y del 03-12 (09:00:48 UTC, producción, `iad1`) escribieron los dos logs sin error: `[cron] expirar-pedidos { checked: 0, … }` y `[cron] limpiar-anonimos { checked: 35, deleted: 0, dryRun: true }`. La ruta solo escribe esos logs después de validar el secreto, y sin errores responde 200. Los logs de Vercel no guardan el código HTTP, y el MCP no llega más atrás de unos 2 días, así que no se revisaron los días entre el 29-10 y el 01-12 | 👥 | 🔴 | ✅ |
| T8 | ✅ **Buzón real:** `tecnologiaslusar@outlook.com` (04-12-2026). `NEXT_PUBLIC_CONTACT_EMAIL` en `.env.local` y en Vercel, desplegado con `5154773` y comprobado en `audazia.dev`: el pie, Contacto y Términos muestran el correo nuevo y ya no aparece `hola@almacen.cl`. Las 6 plantillas de Supabase Auth, pegadas de nuevo en el panel por el dueño | 👥 | 🔴 | ✅ |
| T9 | ✅ Rol `admin` quitado a `prueba.fase5@almacen.cl` (03-12-2026, con el visto bueno del dueño). Queda un solo admin: `lucassalazarc@outlook.com` | 🤖 | 🔴 antes de producción | ✅ |
| T10 | Revisar los [textos propuestos de la 7.4](../04-diseno/textos-propuestos.md#74--administración) (administración: motivos de anulación para el cliente, *Esperando el pago*, *Devuelve el pago*, correo de una transferencia anulada que pide los datos bancarios, avisos *Listo: …*) | 👤 | — (quedan así si no dices nada) | ⏳ |
| T12 | Revisar los [textos y propuestas de la 7.5](../04-diseno/textos-propuestos.md#75--direcciones-favoritos-y-datos-personales) (estado vacío y avisos de Direcciones, tope de 10, confirmar al eliminar, favorito pendiente que se guarda al ingresar, *Deshacer*, sin *Te avisamos si baja de precio*, precarga del nombre y el teléfono en el checkout) | 👤 | — | ⏳ |
| T14 | Revisar los [textos y propuestas de la 7.6](../04-diseno/textos-propuestos.md#76--reseñas) (invitado, sin pedido entregado, editar la propia, *Tu nombre*, firma fija, sin opiniones, sin *Ver las N opiniones*) | 👤 | — | ⏳ |
| T17 | Al lanzar: `BEST_SELLERS_SINCE` con la fecha de lanzamiento (por ejemplo `2026-11-15T00:00:00-03:00`) en Vercel → *Settings → Environment Variables* → Production, y redesplegar (sin ella, *Destacados*). Revisar las [propuestas de la 7.7](../04-diseno/textos-propuestos.md#77--los-más-vendidos) (ventana de 90 días, solo con stock, *Destacados* entero con 0 a 3 vendidos, empate por la venta más reciente) | 👤 | 🟢 | ⏳ |
| T20 | **Revisar los borradores de Ayuda** (03-12-2026): las 7 páginas `/ayuda/*` las escribió el agente con las reglas de la tienda y muestran *Texto en revisión*. Las decisiones que tomó por ti están en [textos propuestos](../04-diseno/textos-propuestos.md#fase-8--páginas-de-ayuda). Términos y privacidad, además, con un abogado. Cuando apruebes una página, 🤖 le quita el aviso y pone la fecha | 👤 | 🔴 (términos y privacidad) | ⏳ |
| T18 | ✅ **Limpieza de invitados activa** (04-12-2026, con el visto bueno del dueño): `ANON_CLEANUP_ENABLED=true` en Vercel → Production, desplegado con `ce54742`. Borra los invitados sin pedidos con 30 días sin actividad, hasta 500 por ejecución (el 02-12 y el 03-12 había 35 candidatos). En el log debe aparecer `[cron] limpiar-anonimos { …, dryRun: false }` | 👤 | 🟢 | ✅ |
| 7c | ✅ Suscripción del footer (B21): **queda deshabilitada** hasta tener un proveedor de newsletter (confirmado por el dueño, 04-12-2026). El campo y el botón ya estaban deshabilitados | 👤 | 🟢 | ✅ |
| T21 | ✅ **Nombre *Audazia* en Supabase** (04-12-2026, hecho por el dueño): *Sender name* `Audazia` en *SMTP Settings* y los seis cuerpos de `supabase/templates/` pegados de nuevo, con el asunto *Te invitamos a Audazia*. Desplegado en `713db45` | 👤 | 🔴 antes de producción | ✅ |
| T22 | ✅ **Razón social, RUT y domicilio legal** (04-12-2026, datos del dueño): *Tecnologías Salazar SpA · 78.564.976-1*, domicilio en Tajamar 223, Departamento 302, Las Condes (el mismo del retiro). En `STORE` (`legalName`, `rut`, `legalAddress`): pie del sitio y de los correos, Términos, Privacidad y Contacto; y en las plantillas de Supabase Auth (van con T8) | 👤 | 🔴 antes de producción | ✅ |
| T23 | **Revisar los textos de metadata y accesibilidad** (04-12-2026): títulos y descripciones para buscadores y redes, la imagen para redes y los textos que solo oyen los lectores de pantalla (*Ir al contenido*, *Buscar en la tienda*, *Eliminar {producto}*…), en [textos propuestos](../04-diseno/textos-propuestos.md#fase-8--metadata-y-accesibilidad). La descripción del Inicio repite la frase del hero (*Cerámica de Pomaire, mantas de Chiloé… talleres de Chile*): si el catálogo real no es así, 🤖 la cambia en el hero, en la metadata del Inicio y del layout y en la imagen OG | 👤 | — (quedan así si no dices nada) | ⏳ |
| T24 | **Cargar `FLOW_API_KEY` de producción como *sensitive*** en Vercel. Hoy la de sandbox está como *encrypted* y se puede volver a leer (Vercel la marca `readable-secret`); con la de sandbox da igual. Al cargar las credenciales de producción de Flow: borrar la variable y crearla de nuevo como *sensitive*, igual que `FLOW_SECRET_KEY` ([variables](../07-referencia/variables-de-entorno.md)) | 👤 | 🔴 con las credenciales de producción | ⏳ |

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
| ✅ Arreglo de la lista de `/admin` en móvil (`position: relative` en `.tableWrap`, trampa 112): verificado en local el 04-12-2026, en el commit `2915abd` y desplegado con `aeb6e34`. Sin revisar en producción, porque `/admin` pide la sesión del admin | 🟠 |
| ✅ `npm audit` en 0 (04-12-2026, D-036): eran 9 (1 crítica de desarrollo y 7 avisos de Next 16.4.2); `npm audit fix` y Next 16.5.0, con el visto bueno del dueño | 🟠 |
| ✅ Región de las funciones (04-12-2026, con el visto bueno del dueño): de `iad1` (Washington) a `pdx1` (Portland), junto a Supabase (`us-west-2`), con `"regions"` en `vercel.json` (`ce54742`). La búsqueda sin caché bajó de 1,25 s a ~0,66 s (mediana); la Ficha sale del caché y casi no cambia ([checklist](../07-referencia/checklist-produccion.md)) | 🟠 |
| ✅ `NEXT_PUBLIC_SITE_URL` solo en Production (04-12-2026, D-040): en Vercel se quitó de Preview y `publicSiteUrl()` (`src/lib/site-url.ts`) usa `https://${VERCEL_URL}` cuando falta, así los retornos de pago, los correos y las canónicas de un preview no van a `audazia.dev`. Los pagos en un preview siguen chocando con *Deployment Protection* (trampa 116) | 🟢 |
| ✅ Filtros **Tipo** y **Color** del Listado (04-12-2026, M5, D-039): tablas `product_types` y `colors`, chips con muestra, `brand_slug` (B20) y muestras de la Ficha desde la BD (B33). Al cargar el catálogo real, cada producto necesita su tipo y cada color nuevo su fila en `colors` ([checklist](../07-referencia/checklist-produccion.md)). Desplegado el 04-12-2026 (`aeb6e34`) y comprobado en `audazia.dev`: Cerámica muestra 4 tipos y 3 colores, *Tazas + Platos* → 2, *Terracota* → 1, Cocina sin Color, Ofertas sin Tipo, y la Ficha con las muestras de la tabla `colors` | 🟢 |
| ✅ Feriados de **2028** en `src/lib/chile/business-days.ts` (04-12-2026): calculados con las reglas de traslado y contrastados con calendariochile.com, porque todavía no hay calendario oficial. **Revisarlos cuando se publique el oficial** (feriados nuevos por ley o por elecciones) y agregar 2029 antes de diciembre de 2028. Sin los regionales: el despacho sale de Santiago | 🟢 |
| ✅ **Revisión de accesibilidad** (04-12-2026): axe-core sin fallas en 19 pantallas, en claro y oscuro, a 1280 y 390 px; no hubo que cambiar tokens. Arreglos: *Ir al contenido*, foco que ya no cae al `<body>` (eliminar o deshacer en el carro, el cupón, los pasos del checkout), foco en el primer campo con error, foco visible en alto contraste, nombres de landmarks y *Eliminar {producto}*. Reglas en [principios](../04-diseno/principios-voz-y-accesibilidad.md); lo que quedó, en *Mejoras para después* | 🟢 |
| ✅ **Metadata y Open Graph por página** (04-12-2026, D-042): `metadataBase`, título y descripción por página, canónicas sin filtros, `noindex` en las privadas, `robots.txt`, `sitemap.xml` y una imagen OG de la marca. Textos en [textos propuestos](../04-diseno/textos-propuestos.md#fase-8--metadata-y-accesibilidad) | 🟢 |

### Datos del negocio (👤)

| Qué | Prioridad |
|---|---|
| ✅ **Razón social, RUT, domicilio y correo de contacto reales** (04-12-2026, T22 y T8): *Tecnologías Salazar SpA · 78.564.976-1 · tecnologiaslusar@outlook.com* | 🔴 |
| **Términos y condiciones** y **política de privacidad**: hay borradores del agente en `/ayuda/terminos` y `/ayuda/privacidad` (T20); falta tu revisión, idealmente con un abogado (Ley 19.496 del Consumidor; Ley 19.628 y su reforma, la Ley 21.719). El domicilio legal ya está (04-12-2026) | 🔴 |
| **Catálogo real:** productos, precios, stock y fotos 4:5 | 🔴 |
| **Cupones reales.** ✅ BIENVENIDA10 y DESCUENTO5000 desactivados (04-12-2026, decisión del dueño; se pueden reactivar). Falta, si los quieres, crear los cupones reales: código, descuento y condiciones | 🔴 |
| Textos de *Despacho y plazos* y del contacto: borradores en `/ayuda/*` (T20) | 🟠 |
| ✅ Tipos de producto para los filtros del Listado (04-12-2026): Cerámica (Tazas, Platos, Fuentes, Floreros), Textiles (Cojines, Mantas, Paños), Velas y aromas (Velas, Difusores), Cocina (Frascos, Utensilios, Tablas). Se cambian en la tabla `product_types` sin tocar el código | 🟠 |
| ✅ Reglas confirmadas por el dueño (04-12-2026): express en todas las comunas de la RM (también las rurales), retiro desde el día hábil siguiente ([reglas de negocio](../05-dominio/reglas-de-negocio.md#despacho)) | 🟢 |

### Proveedores y cuentas (👤)

| Qué | Prioridad |
|---|---|
| **Transbank:** contrato, código de comercio de producción, validación aprobada (piden evidencias de la integración: el agente las prepara), llave secreta y una compra real de prueba | 🔴 |
| **Flow:** cuenta de producción, medios de pago, `apiKey` y `secretKey` (en Vercel, las dos como *sensitive*, T24) | 🔴 |
| **Boleta y factura electrónica:** proveedor autorizado por el SII (D-012). *Descargar boleta* sigue oculto | 🔴 |
| Llave `almacen-produccion` de **Resend** en Vercel (hoy la local) y revisar si los correos caen en spam | 🔴 |
| ✅ **Vercel Pro** (04-12-2026, el dueño): Hobby no admitía uso comercial; con Pro el cron vuelve a cada 10 min (D-021) | 🔴 |
| Integración con Starken para el seguimiento (hoy el código se escribe a mano) | 🟢 |

### Supabase

| Qué | Quién | Prioridad |
|---|---|---|
| ✅ **Base de datos compartida:** el dueño decidió seguir con un solo proyecto, `nswchmyzgcutyehhuche`, que es el de producción (04-12-2026, D-038). No habrá un proyecto aparte para desarrollo. Antes de abrir hay que borrar los datos de prueba (fila siguiente) | 👥 | 🔴 |
| **Borrar los usuarios y pedidos de prueba** (pasos en el checklist, *Base de datos*) | 👥 | 🔴 |
| ✅ **Leaked password protection** activa (04-12-2026, el dueño). Comprobado con `get_advisors`: el aviso ya no aparece | 👤 | 🔴 |
| **Respaldos** y revisar el plan de Supabase (límites de Auth, base y almacenamiento) | 👤 | 🔴 |
| ✅ **Require current password when updating** activa desde el 04-12-2026 (D-037), en vez de *Secure password change*, que rompe la cuenta del invitado con una sesión de más de 24 h. Datos personales pide *Contraseña actual* (`70d2725`); probado por el dueño en `audazia.dev`: la actual equivocada da el error y la correcta cambia la contraseña | 👥 | 🟠 |
| ✅ **Captcha** con Turnstile: activo desde el 04-12-2026 (D-035). Widget, variable en Vercel, *Secret key* en Supabase, prueba en `audazia.dev` y Cloudflare en la política de privacidad | 👥 | 🟠 |

### Infraestructura (👥)

| Qué | Prioridad |
|---|---|
| **Variables de producción que faltan:** credenciales de producción de Webpay y Flow, llave de Resend de producción; al lanzar, `BEST_SELLERS_SINCE` (T17). `ANON_CLEANUP_ENABLED` ✅ (T18, 04-12-2026) | 🔴 |
| ✅ La plataforma **sobrescribe `x-forwarded-for`** (el rate limiting usa esa IP): comprobado en producción el 04-12-2026 ([checklist](../07-referencia/checklist-produccion.md)) | 🔴 |
| **Cron:** ✅ corrió a diario con 200 (T11, 03-12-2026). Con Pro, `vercel.json` ya dice cada 10 min (04-12-2026): falta el push y comprobar las primeras ejecuciones | 🔴 |
| **Pagos en sandbox sobre un sitio público:** no anunciar el sitio hasta tener las credenciales de producción | 🔴 |
| ✅ `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`: **no aplica en Vercel** (04-12-2026, D-041). Next la genera en el build y la deja en la salida, así que todas las instancias de un despliegue usan la misma. Solo haría falta si se sale de Vercel a varios servidores con builds distintos | — |
| **Monitoreo:** revisar *Observability* de Vercel después de las primeras compras (y, si se quiere, un servicio de uptime sobre la página de inicio) | 🟠 |
| `get_advisors` (seguridad y rendimiento) justo antes de publicar. **Corrido el 04-12-2026: sin errores**, solo los avisos ya aceptados ([seguridad RLS](../03-base-de-datos/seguridad-rls.md)), 7 índices sin uso (normal con poco tráfico) y *Auth DB connections* fijo en 10 (INFO: solo importa si se agranda la instancia). Repetirlo antes de abrir | 🟠 |

### Verificación final (antes de abrir)

| Qué | Quién | Prioridad |
|---|---|---|
| `npm run build` (borrando `.next`), `npm run lint` y `npm run test:run` sin errores. **OK el 04-12-2026** (358 tests; E2E de catálogo, carro y acceso: 23 pasan y 3 se omiten a propósito). Repetirlo con el último commit antes de abrir | 🤖 | 🔴 |
| **Compra real con Webpay** (Transbank pide una de $50) y anularla o reembolsarla | 👥 | 🔴 |
| **Compra real con Flow** (con la `urlConfirmation` de producción) y una **transferencia** confirmada desde la administración | 👥 | 🔴 |
| Casos de pago en producción: aprobado, rechazado, abortado, timeout, recarga del retorno y pago tardío (✅ en integración/sandbox) | 🤖 | 🔴 |
| Compra como invitado y con cuenta, en escritorio y en un celular real; un correo de transferencia llega con la llave de producción | 👥 | 🔴 |
| ✅ Rate limiting en producción (M14): el cupón inexistente número 11 en 10 minutos queda bloqueado. Repetido el 04-12-2026 en `audazia.dev` con Playwright: del 1 al 10, *no es válido*; el 11, *Hiciste muchos intentos*; `rate_limits` con una clave y 10 intentos | 🤖 | 🔴 |
| Seed de prueba fuera de la base de producción y caché de Next invalidada después de cargar el catálogo real (trampa 47) | 🤖 | 🔴 |
| ✅ Alertas de `payment_alerts`: **las atiende el dueño** (04-12-2026), desde *Necesitan una acción* en `/admin`. La única abierta, la `refund_failed` del 1042, es de prueba y se va con los datos de prueba | 👤 | 🟠 |
| ✅ Revisión visual de todas las pantallas en claro y oscuro, a 1280 y 390 px (04-12-2026): 53 pantallas y estados × 4 variantes, con chequeos automáticos (sin desborde, sin texto bajo AA, sin errores de consola). Un arreglo: la lista de `/admin` ensanchaba la página en móvil (trampa 112). Detalle y mejoras menores en el [avance](../08-estado/avance.md) | 🤖 | 🟠 |
| **Repetir la revisión visual con las fotos reales** (después de `next/image`, D-015): las imágenes cambian el alto de las tarjetas, la Ficha y el tema oscuro (hoy son *placeholders* claros). A 1280 y 390 px, claro y oscuro, y además **en un celular real** (el zoom, el teclado y el widget de Turnstile no se ven igual en Playwright). Cómo rehacer el spec: [avance](../08-estado/avance.md) | 👥 | 🟠 |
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
| Aviso para el invitado en Ingresar (*Para ver tu cuenta, ingresa o crea una*) | Si el dueño lo pide | 7.8 |
| *Pago no completado en Flow*, versión móvil | Sin diseño ([templates](../04-diseno/templates.md)) | Diseño |
| Color agotado en el `VariantPicker`: solo baja la opacidad, y en oscuro parece un color más (Terracota se ve café). Agregar una diagonal o un borde punteado | — | Revisión visual (04-12-2026) |
| *Te podría gustar* del Carro sugiere productos que ya están en el carro (la sección es del servidor y no ve el carro del cliente) | — | Revisión visual |
| Mis pedidos ordena solo por `placed_at`: con dos pedidos del mismo instante (solo en el seed) el orden cambia. Agregar `order_number` como desempate | — | Revisión visual |
| *Sin resultados* usa comillas rectas en el título (*"xilofono"*) y curvas en el consejo (*“taza”*) | Si el dueño lo pide | Revisión visual |
| Modal *Anular el pedido* en móvil: *Volver al pedido* y *Anular pedido* quedan en dos filas alineadas a la derecha, de distinto ancho; a todo el ancho se leerían mejor | Sin diseño móvil | Revisión visual |
| *Ir al contenido* en `/admin` (el resto de la tienda ya lo tiene) | Probarlo con la sesión del admin | Accesibilidad (04-12-2026) |
| Anunciar con `aria-live` la cantidad del `QuantityStepper` al usar + y −, y el precio o el stock al cambiar de variante en la Ficha | — | Accesibilidad |
| En Ayuda, el `h2` *Ayuda* del menú lateral va antes del `h1` de la página | — | Accesibilidad |
| El menú móvil (`<details>`) no se cierra con Esc | — | Accesibilidad |
| Probar en el navegador el foco entre los pasos del checkout, en los formularios de Ingresar con errores y al aplicar un cupón (hoy lo cubren los tests unitarios) | Con una sesión de prueba | Accesibilidad |
