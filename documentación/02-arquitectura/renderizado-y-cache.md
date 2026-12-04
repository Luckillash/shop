---
title: "Renderizado y caché (Cache Components), rate limiting y lock de pago"
description: "Qué se cachea con 'use cache', qué perfil cacheLife usar, la convención de tags, quién invalida cada tag, cómo tratar los datos por usuario y dónde viven el rate limiting y el lock de pago."
keywords: ["cache", "use cache", "use cache: private", "cacheLife", "cacheTag", "revalidateTag", "updateTag", "suspense", "static shell", "rate limit", "rate_limits", "idempotencia", "lock"]
related: ["01-fundamentos/stack-y-versiones.md", "02-arquitectura/rutas-y-paginas.md", "02-arquitectura/decisiones.md"]
source: ["next.config.ts", "node_modules/next/dist/docs/app/getting-started/caching.md", "node_modules/next/dist/docs/app/getting-started/revalidating.md", "node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md", "src/lib/rate-limit.ts", "src/lib/rate-limit-server.ts", "03-base-de-datos/sql/2026-12-03_rate_limits_m14.sql"]
estado: "propuesta"
---

# Renderizado y caché

> **Úsalo cuando:** escribes una consulta o una página y debes decidir si se cachea, por cuánto tiempo y cómo se invalida.

## Modelo (con `cacheComponents: true`)

- Por defecto **nada se cachea**: todo se ejecuta en cada request.
- Lo marcado con `'use cache'` (una función o un componente) entra en el **static shell** y se puede prefetchear.
- Lo que no está cacheado y es async (consultas, `cookies()`, `headers()`, `searchParams`, `params`) va dentro de **`<Suspense>`**. Si no, el overlay de desarrollo muestra el aviso *blocking-route*.
- Dentro de `'use cache'` **no se puede** llamar a `cookies()`/`headers()`. Por eso **el catálogo se consulta con el cliente anónimo de Supabase** (sin cookies), y lo que depende del usuario no se cachea en el servidor, o usa `'use cache: private'`.
- Acompaña cada `'use cache'` con un `cacheLife(...)`. Sin él se aplica el perfil `default`.

## Qué se cachea

| Datos | Función sugerida | `cacheLife` | Tags | Notas |
|---|---|---|---|---|
| Árbol de categorías | `getCategories()` | `days` | `categories` | Cambia poco |
| Productos destacados y nuevos (Inicio) | `getFeaturedProducts()`, `getNewProducts()` | `hours` | `products` | |
| *Los más vendidos* (Inicio, 7.7) | `getBestSellers(since, 4)` → `rpc('best_selling_products')` con `createSupabaseAdmin()` + `getProductsByIds(ids)` | `hours` | `products` | `since` sale de `BEST_SELLERS_SINCE` (D-032): sin ella devuelve `[]` sin consultar. Si falla, `[]` y un `console.error`. Ningún pago lo invalida: se pone al día con la revalidación de 1 h |
| Listado por categoría y filtros | `listProducts({ category, filters, sort, page })` | `minutes` | `products`, `category:<slug>` | Los argumentos forman la clave. Normaliza el orden de los filtros para no fragmentar la caché |
| Opciones de Tipo y Color del Listado (M5) | `getListingFacets(scope)` | `hours` | `products`, `category:<slug>` | Lee `product_catalog`, `product_types` y `colors`. Al editar tipos o colores en Supabase, invalidar `products` |
| Ficha de producto | `getProductBySlug(slug)` | `hours` | `products`, `product:<slug>` | Sin stock. El stock se lee aparte. Incluye el código de cada color (`colors`, B33) |
| Stock de las variantes | `getVariantStock(productId)` | `seconds` o sin caché | `stock:<productId>` | Es lo que más cambia. Va en su propio `<Suspense>` |
| Reseñas publicadas | `getReviews(productId)` | `hours` | `reviews:<productId>` | Las 10 más recientes con su firma (M11) y el promedio y total de `product_catalog` (7.6) |
| Búsqueda | `searchProducts(q)` | `minutes` | `products` | No pongas datos personales en la clave |
| Carro, pedidos, direcciones, perfil | — | **No se cachean en el servidor** | — | Dependen de la sesión. Si hace falta, `'use cache: private'` |

## Quién invalida

| Evento | Llamada | Dónde |
|---|---|---|
| Un admin edita un producto o una variante | `revalidateTag('product:<slug>', 'max')` + `revalidateTag('products', 'max')` | Server Action de administración (no existe) |
| Se crea un pedido (baja el stock) | `revalidateTag('stock:<productId>', 'max')` por cada producto del pedido | Acción de checkout, después de `place_order` |
| Se anula un pedido (vuelve el stock) | Lo mismo | Cron de expiración / `cancel_order` |
| El usuario publica o edita una reseña y debe verla de inmediato | `updateTag('reviews:<productId>')` + `refresh()`, y `revalidateTag('products', 'max')` para el promedio de los listados (D-031) | `publishReview` (`src/lib/reviews/actions.ts`; `updateTag` **solo** funciona en una Server Action) |
| Se paga un pedido (cambia el ranking de *Los más vendidos*) | **Nada** (D-032): `getBestSellers` se revalida cada hora. Invalidar `products` en cada pago vaciaría todo el catálogo; desde un webhook o el cron solo podría ser `revalidateTag` | — |
| Cambio masivo del catálogo (seed, importación) | `revalidateTag('products', 'max')` y `revalidateTag('categories', 'max')` | Route Handler protegido o script |

Reglas:

- `revalidateTag` **siempre con dos argumentos** (`'max'` = stale-while-revalidate).
- Para que el usuario vea su propio cambio en el mismo request: `updateTag`. Para refrescar el router desde una acción: `refresh()`.
- Los tags y argumentos se guardan en texto plano: **no** uses correos, RUT ni tokens.

## Rate limiting y lock de pago

No son caché, pero viven en PostgreSQL junto al resto (D-005 ✅ en [decisiones.md](decisiones.md)). El rate limiting es **fail-open**; el lock de pago no, porque es la garantía de que un pago no se confirma dos veces.

| Uso | Clave o columna | Operación | Notas |
|---|---|---|---|
| **Rate limiting** | `rate_limits.key` = `rl:<acción>:<ip|user>` | Ventana fija: `rpc('rate_limit_count')` y `rpc('rate_limit_hit')` (atómico, `INSERT … ON CONFLICT`) con `service_role`, timeout de 1500 ms | ✅ Aplicar cupón (`rl:coupon:<ip>`), login, crear cuenta, recuperar y cambiar contraseña, invitado, crear pedido (`rl:order:<user>`), reintentar el pago (`rl:payment:<user>`, 20 por hora) y opiniones. `rateLimiter` en `src/lib/rate-limit-server.ts` (`server-only`), reglas en `src/lib/rate-limit.ts`. El cron diario borra los vencidos (`purge_rate_limits()`). Propuesto: newsletter |
| **Lock de confirmación de pago** | `payments.confirming_until` | `rpc('claim_payment', { p_seconds: 60 })` antes del `commit` o `getStatus`; lo libera `releaseClaim` (`src/lib/payments/service.ts`) al terminar | ✅ Fase 6. El retorno de Webpay puede llegar dos veces (doble clic, recarga) y el `commit` no es idempotente: el segundo falla. Flow puede repetir `urlConfirmation`. Ocupado → `busy`, y el navegador ve *Estamos confirmando tu pago* (trampa 29) |

La tabla `rate_limits` es solo un contador con vencimiento: **no** la uses para cachear el catálogo (eso lo hace `'use cache'`).
