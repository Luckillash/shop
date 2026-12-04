---
title: "Funciones RPC y triggers: place_order, cancel_order, is_admin y automatismos"
description: "Contrato exacto de place_order y cancel_order (parámetros, validaciones, efectos, errores, permisos), is_admin, y qué hace cada trigger del esquema."
keywords: ["place_order", "cancel_order", "rpc", "is_admin", "trigger", "handle_new_user", "sync_order_on_payment", "set_order_status_timestamps", "protect_profile_role", "guard_review_publication", "ensure_single_default_address", "set_updated_at", "security definer", "rate_limit_count", "rate_limit_hit", "purge_rate_limits"]
related: ["03-base-de-datos/tablas-pedidos-y-pagos.md", "05-dominio/ciclo-de-vida-del-pedido.md", "06-implementacion/checkout-y-pedidos.md"]
source: ["03-base-de-datos/sql/ecommerce_schema.sql §2, §9, §10, §11"]
estado: "vigente"
---

# Funciones RPC y triggers

> **Úsalo cuando:** vas a crear o cancelar un pedido, o algo cambia "solo" en la base de datos y quieres saber por qué.

## `place_order(...) → uuid` (M2, fase 5)

Firma (cambió el 2026-10-24; la anterior `(uuid, text, text)` se borró, trampa 20):

```
place_order(p_shipping_method text, p_payment_method text, p_contact_email text, p_customer_rut text,
            p_shipping_address_id uuid = null, p_recipient_name text = null, p_recipient_phone text = null,
            p_document_type text = boleta, p_invoice jsonb = null, p_coupon_code text = null,
            p_notes text = null) → uuid
```

Crea el pedido a partir del **carro en la BD** del usuario, en una sola transacción. Es `security definer` y solo la pueden ejecutar `authenticated` (incluye las sesiones anónimas) y `service_role`. La llama `placeOrder` (`src/lib/checkout/actions.ts`) con el cliente del usuario, **después de `syncUserCart`**.

```ts
const { data: orderId, error } = await supabase.rpc("place_order", {
  p_shipping_method: "standard",          // standard · express · pickup
  p_payment_method: "webpay",             // webpay · flow · transfer
  p_contact_email: "ana@correo.cl",
  p_customer_rut: "12345678-5",
  p_shipping_address_id: addressId,       // retiro: undefined + p_recipient_name y p_recipient_phone
  p_document_type: "boleta",              // factura: + p_invoice { business_name, rut, activity }
  p_coupon_code: "BIENVENIDA10",
});
```

Pasos:

1. `auth.uid()` debe existir → *Debes iniciar sesión para comprar* (`hint: auth`). **Con el cliente admin falla**, porque `auth.uid()` es null.
2. Valida método de despacho, medio de pago, documento, correo y RUT no vacío; con factura, los tres datos de `p_invoice` → `hint: input`.
3. Retiro: exige nombre y teléfono de quien retira y arma `shipping_address` con la tienda (`type: "pickup"`, D-014). Domicilio/express: la dirección debe ser del usuario → *Dirección de despacho no válida* (`hint: address`); se copia con `type: "delivery"`. Express fuera de la RM → *El despacho express es solo para la Región Metropolitana* (`hint: express_region`).
4. El carro debe tener ítems → *El carrito está vacío* (`hint: empty_cart`).
5. **Bloquea las variantes** (`for update`, ordenadas por id) y valida cada una: inactiva → `hint: unavailable`; `stock < quantity` → `hint: stock`. En ambos, `detail` = nombre del producto.
6. `subtotal` con `coalesce(v.price, p.base_price)`.
7. Cupón (si viene): lo bloquea y valida como `validate_coupon` (`hint`: `invalid` · `exhausted` · `used` · `min_order` con `detail` = mínimo). Descuento **redondeado a pesos**: `round(subtotal × value / 100)` o `round(least(value, subtotal))`.
8. **Despacho (D-011):** `pickup` 0 · `express` 4.990 (solo RM, ver paso 3) · `standard`: 0 si `subtotal − descuento ≥ 39.990`, 3.990 si la región es `Metropolitana de Santiago`, si no 6.990.
9. Inserta `orders` (`pending`, `total = subtotal − descuento + despacho`, `tax_total = round(total × 19 / 119)` (D-012), `contact_email` en minúsculas, `customer_rut`, métodos, documento, `invoice_details`, `expires_at` = +30 min o +48 h con transferencia (D-010)) y `order_items` (snapshots).
10. **Descuenta el stock** y registra `inventory_movements` (`sale`, cantidades negativas).
11. Registra `coupon_redemptions` y suma 1 a `used_count`.
12. **Vacía `cart_items`.** Devuelve el `id` del pedido.

Si algo falla, nada se aplica. Los mensajes dicen "carrito" (trampa 17): la app no los muestra tal cual, sino que traduce el `hint` con `orderFailure()` (`src/lib/checkout/order-errors.ts`).

Verificado el 2026-10-24 con los pedidos 1001 (domicilio RM, Webpay, BIENVENIDA10: $52.960 − $5.296, despacho gratis, IVA $7.610, vence en 30 min) y 1002/1003 (retiro, transferencia, factura: $20.480, vence en 48 h).

## `cancel_order(p_order_id uuid, p_reason text = null, p_note text = null) → void` (M8, fase 7)

Anula un pedido y **devuelve el stock**. Es `security definer`. Pueden ejecutarla `authenticated` y `service_role`. Desde la M8 (2026-10-25) recibe el motivo: la firma de un solo parámetro se borró.

| Quién llama | Puede anular |
|---|---|
| Cliente (`auth.uid()` = dueño) | Solo sus pedidos `pending`. Si no es el dueño: *Pedido no encontrado*. Si no está pendiente: *Solo puedes cancelar pedidos pendientes de pago*. El motivo es siempre `cliente` (ignora `p_reason`) |
| Admin o **`service_role`** (`auth.uid()` null) | Pedidos `pending`, `paid` o `processing`. Otros estados → *Un pedido en estado X no se puede cancelar* |

- `p_reason`: `vencio` (el cron) · `tienda` · `cliente`, o null. Otro valor → *Motivo de anulación no válido*.
- `p_note`: texto que ve el cliente (*Sin stock*); se guarda sin espacios a los lados, vacío = null.

Efectos: suma el stock de vuelta (`inventory_movements` con `cancellation`), borra `coupon_redemptions` y resta 1 a `used_count`, y pasa el pedido a `cancelled` con `cancel_reason` y `cancel_note` (el trigger llena `cancelled_at` y registra el evento `cancelled` con el motivo).

**No hace el reembolso del dinero.** Si el pedido estaba `paid`, hay que llamar a `refund` en Webpay o Flow por separado y marcar el pago como `refunded`.

Uso típico: el cron de vencimiento ([06-implementacion/pago-transferencia.md](../06-implementacion/pago-transferencia.md)) la llama con el cliente admin.

## Acciones de la administración (M9, fase 7.4, D-029)

Todas `security definer`, `search_path = ''` y **solo `service_role`**: las llaman las Server Actions de `src/lib/admin/actions.ts` después de `getAdminUser()` y `canTransition()`. Reciben el id del admin y lo validan otra vez (`profiles.role = 'admin'`); lo fijan con `set_config('shop.actor_id', …, true)` en la misma transacción, así `log_order_event` registra al admin como actor. Errores con `hint`: `forbidden` (no es admin), `not_found`, `stale` (el pedido ya no está en el estado que vio la página) y `transition`.

| Función | Qué hace |
|---|---|
| `admin_act_as(p_admin_id)` | La comprobación y el `set_config` que usan las demás |
| `admin_confirm_transfer(p_order_id, p_admin_id, p_operation = null) → order_status` | Exige `pending` con `payment_method = 'transfer'` y un intento de transferencia `pending`; llama `settle_payment(…, 'paid', …)` (el trigger pasa el pedido a `paid`) y guarda `confirmed_by`, `confirmed_at` y `operation_number` en el intento y el N.º de operación en el evento `paid` |
| `admin_advance_order(p_order_id, p_admin_id, p_from, p_to, p_carrier, p_tracking)` | Solo `paid → processing`, `processing → shipped` (con transportista y código) y `shipped → delivered`; el pedido tiene que seguir en `p_from` |
| `admin_cancel_order(p_order_id, p_admin_id, p_from, p_note)` | Los intentos `pending` pasan a `failed` y llama `cancel_order(p_order_id, 'tienda', p_note)`. **No reembolsa**: lo hace la acción con la pasarela |
| `admin_mark_refunded(p_order_id, p_admin_id, p_manual)` | `cancelled → refunded` de un pedido cobrado. `p_manual`: la transferencia que el admin devolvió a mano (el intento pasa a `refunded` y queda el evento `refund`). Si no, exige que no quede ningún pago `paid` y que haya uno `refunded` |
| `admin_resolve_alert(p_alert_id, p_admin_id) → boolean` | `resolved_at = now()` y el evento `alert_resolved` en el pedido. `false` si ya estaba resuelta |

## `is_admin() → boolean`

`security definer`, `stable`. Devuelve true si `profiles.role = 'admin'` para `auth.uid()`. Se usa en todas las políticas de RLS. Úsala también en la app si necesitas saber si el usuario es admin: `rpc('is_admin')`. Así lo hacen `getAdminUser()` y `requireAdmin()` (`src/lib/auth/session.ts`, fase 7).

## `search_products(q text, max_results int = 24) → setof product_catalog`

`security invoker` (respeta el RLS: solo productos activos), `stable`, `search_path = ''`. Ejecutable por `anon` y `authenticated`. Agregada en la fase 3 (D-016).

1. Full-text en español: `search_vector @@ websearch_to_tsquery('spanish', q)`, ordenado por `ts_rank`.
2. **Solo si el paso 1 no devuelve nada:** `extensions.word_similarity` ≥ 0,4 entre la consulta sin tildes y el nombre o la categoría sin tildes (tolera "tasa", "taz", "ceramica"). Desempata `similarity` con el nombre.

Devuelve como máximo `least(max_results, 48)` filas. La app la llama desde `searchProducts(q)` en `src/lib/catalog/queries.ts`.

## `best_selling_products(p_since timestamptz, p_limit int = 4, p_window_days int = 90) → table (product_id uuid, units bigint)` (M12, fase 7.7, D-032)

`security invoker`, `stable`, `search_path = ''`. **`EXECUTE` solo para `service_role`** (revocado a `public`, `anon` y `authenticated`): como `service_role` salta el RLS, puede leer `order_items` y `orders` sin ser `security definer`. Devuelve **solo** ids de producto y unidades, nunca datos de pedidos ni de clientes.

- Suma `order_items.quantity` de los pedidos `paid`, `processing`, `shipped` y `delivered` con `paid_at >= greatest(p_since, now() - p_window_days días)`.
- Solo productos activos con alguna variante activa con `stock > 0`.
- Orden: unidades, después la venta más reciente y después el id. Máximo `least(p_limit, 24)` filas.

La app la llama desde `getBestSellers(since, 4)` en `src/lib/catalog/queries.ts`, con `createSupabaseAdmin()` y `since` = `BEST_SELLERS_SINCE`; sin esa variable no la llama. Archivo `sql/2026-10-28_best_sellers_m12.sql`.

## `delete_stale_anonymous_users(p_inactive_days int = 30, p_limit int = 500, p_dry_run bool = false) → jsonb` (M13, fase 7.8, D-033)

`security definer` (borra de `auth.users`), `volatile`, `search_path = ''`. **`EXECUTE` solo para `service_role`** (revocado a `public`, `anon` y `authenticated`). La llama el cron diario (`cleanupAnonymousUsers`, `src/lib/auth/anon-cleanup.ts`). Devuelve `{ checked, deleted }`.

- **Candidatos:** `is_anonymous`, sin `email`, `phone` ni `email_change` pendiente; perfil `customer`; sin filas en `orders` (cualquier estado), `coupon_redemptions`, `order_events` (actor) ni `inventory_movements`; y la actividad más reciente (`created_at`, `last_sign_in_at` o el último refresco de una sesión en `auth.sessions`) anterior a `now() - p_inactive_days`. Los más antiguos primero, hasta `p_limit` (1 a 1000), con `FOR UPDATE SKIP LOCKED`.
- **Borrado:** bloquea sus `profiles` (`FOR UPDATE`, espera a un `place_order` en curso) y borra de `auth.users` volviendo a comprobar `orders` y `coupon_redemptions`. Cascada: `identities`, `sessions`, `profiles` → `addresses`, `carts` (`cart_items`), `wishlist_items`, `reviews`. Todo en una transacción: si falla, no se borra ninguno.
- **`p_dry_run`:** solo cuenta (`deleted = 0`). El cron lo usa mientras `ANON_CLEANUP_ENABLED` no sea `true`.
- Valida `p_inactive_days >= 1` y `p_limit` entre 1 y 1000 (si no, `raise exception`).
- Probada el 28-10-2026 en una transacción revertida con 8 casos (ver D-033 y `sql/2026-10-28_anon_cleanup_m13.sql`).

## Rate limiting (M14, D-005)

Las tres son `security definer`, `search_path = ''` y **solo `service_role`** (revocado a `public`, `anon` y `authenticated`). Trabajan sobre la tabla [`rate_limits`](modelo-de-datos.md#tabla-rate_limits-m14) (ventana fija). Migración `rate_limits_m14` (03-12-2026), archivo `sql/2026-12-03_rate_limits_m14.sql`. Las llama `src/lib/rate-limit-server.ts` con `createSupabaseAdmin()`.

### `rate_limit_count(p_key text) → int`
- `stable`. Intentos de la ventana abierta de `p_key`; `0` si no hay fila o ya venció. La usa `rateLimiter.isLimited` (límite alcanzado si el total es `>=` al de la regla); no cuenta un intento.

### `rate_limit_hit(p_key text, p_window_seconds int) → int`
- `volatile`. Suma 1 y devuelve el total de la ventana, en una sola sentencia (`insert … on conflict (key) do update`): es atómica ante intentos simultáneos. Si no hay fila, la crea con `hits = 1` y `expires_at = now() + p_window_seconds`; si la ventana venció, abre una nueva desde 1. La usa `rateLimiter.hit`.
- Valida `p_key` (no vacía, máx. 200 caracteres) y `p_window_seconds` entre 1 y 86400 (si no, `raise exception`).

### `purge_rate_limits() → int`
- `volatile`. Borra las filas con `expires_at <= now()` y devuelve cuántas. La llama el cron diario (`purgeRateLimits()`, trabajo `limpiar-rate-limits` de `/api/cron/expirar-pedidos`).

## `validate_coupon(p_code text, p_subtotal numeric, p_user_id uuid = null) → table (code, discount, description)`

`security definer`, `stable`, `search_path = ''`. **Solo `service_role`** tiene `EXECUTE` (D-019). Migración M3, fase 4 (2026-10-24).

- Mismas reglas que el bloque del cupón de `place_order`: vigencia, `max_uses`, `max_uses_per_user` (solo si llega `p_user_id`) y `min_order_amount`.
- `discount` sale redondeado a pesos: `round(subtotal × value / 100)` o `round(least(value, subtotal))`.
- Errores con `hint`: `invalid` (*Cupón no válido o expirado*), `exhausted`, `used`, `min_order` (`detail` = compra mínima en CLP).
- La llaman `applyCoupon` y `refreshCart` (`src/lib/cart/actions.ts`) con el cliente admin, después del rate limiting y con el subtotal calculado con los precios de la BD.

## Intentos de pago (fase 6, migración `payments_attempts_m4`)

Las tres son `security definer`, `search_path = ''` y **solo `service_role`** (las llama `src/lib/payments/service.ts`, después de verificar que el pedido es del usuario con su propio cliente, o desde un retorno o el cron).

### `start_payment_attempt(p_order_id uuid, p_provider text) → table (payment_id, reference, attempt, amount, order_number, contact_email, expires_at)`
- Bloquea el pedido (`for update`). Errores con `hint`: `input` (medio no válido) · `not_found` · `not_pending` · `expired` · `already_paid` · `too_many` (más de 10 intentos).
- Marca `failed` los intentos `pending` anteriores (`raw_response.superseded_by = n`), cambia `orders.payment_method` y `expires_at` (D-023) e inserta el intento `pending` con `amount = orders.total` y `reference = <order_number>-<n>`. En transferencia, `provider_payment_id = reference`.

### `claim_payment(p_payment_id uuid, p_seconds int = 60) → boolean`
- Lock de la BD: pone `confirming_until = now() + p_seconds` solo si el intento sigue `pending` y nadie lo tiene (o venció). `false` = otro proceso lo está confirmando, o ya no está pendiente. Es el único lock de confirmación (D-005, trampa 29).

### `settle_payment(p_payment_id uuid, p_status payment_status, p_raw jsonb) → table (changed, payment_state, order_state, other_paid)`
- Idempotente. Transiciones: `pending → paid | failed` y `failed → paid` (Flow puede cobrar un intento reemplazado). Libera `confirming_until`.
- Devuelve el estado del pedido **después** del trigger `sync_order_on_payment` y si el pedido ya tenía otro pago `paid`: con eso la app detecta B13 (`order_state = cancelled`) y el doble pago (D-020).

## Triggers

| Trigger | Tabla y evento | Efecto |
|---|---|---|
| `set_updated_at` | `before update` en 12 tablas | `updated_at = now()` |
| `on_auth_user_created` → `handle_new_user()` | `after insert` en `auth.users` | Crea `profiles` (con `full_name` y `avatar_url` de la metadata y, desde M10, `newsletter_opt_in_at = now()` si la metadata trae `newsletter: true`, que es como Crear cuenta manda *Recibir novedades*) y `carts`. También se ejecuta con usuarios **anónimos** |
| `protect_profile_role` | `before update` en `profiles` | Un no admin con sesión no puede cambiar `role` → *No tienes permiso para cambiar el rol* |
| `stamp_newsletter_opt_in` (M10) | `before update of newsletter_opt_in_at` en `profiles` | Con `auth.uid()` (un cliente): activar pone `now()`, una fecha ya puesta se conserva y `null` la vacía; nadie puede escribir una fecha inventada. Sin `auth.uid()` (migraciones, `service_role`) respeta el valor |
| `ensure_single_default_address` | `before insert/update of is_default` en `addresses` | Desmarca las demás direcciones por defecto del usuario |
| `set_order_status_timestamps` | `before update of status` en `orders` | Llena `paid_at`, `shipped_at`, `delivered_at` o `cancelled_at` (si estaban vacíos). **No** hay columna para `processing` ni `refunded` |
| `log_order_event` (M8) | `after insert` y `after update of status` en `orders` | Escribe en `order_events` (el backend agrega además `email`, `refund` y `alert_resolved`, M9): `placed` al crear el pedido (con `payment_method`) y el nuevo estado en cada cambio (`paid` con `provider` y `reference` del pago, `shipped` con `carrier` y `tracking_number`, `cancelled` con `reason` y `note`). Actor: el de `set_config('shop.actor_id', …, true)` si se definió en la transacción, si no `auth.uid()`; `admin` o `customer` según `profiles.role`, `system` sin usuario (cron, pasarelas). Acepta cualquier estado, incluso `pending`: nunca impide un cambio de estado. Sin `EXECUTE` para los clientes |
| `sync_order_on_payment` | `after insert/update of status` en `payments` | Si el pago pasa a `paid`, el pedido `pending` pasa a `paid`. Si el pedido ya está `cancelled`, **no cambia** (ver la trampa en [ciclo de vida](../05-dominio/ciclo-de-vida-del-pedido.md)) |
| `guard_review_publication` | `before insert/update` en `reviews` | Un cliente no controla `is_published` |
| `set_review_author` (M11) | `before insert` en `reviews` | `security definer`. Rechaza una segunda reseña del mismo usuario y producto con un mensaje claro (`23505`). Pone la firma: `author_name` con la regla de `greetingName` y `author_commune` del pedido entregado más reciente con el producto (`null` en el retiro en tienda). Desde un cliente siempre la calcula; sin nombre lanza `review_author_name_missing`. Sin `auth.uid()` (`service_role`) respeta una firma que venga escrita. Sin `EXECUTE` para los clientes |
