---
title: "Visión general del proyecto Shop (tienda Almacén)"
description: "Qué es el proyecto, qué vende, qué está implementado (fases 0 a 7 terminadas), qué falta para abrir al público y qué servicios externos usa."
keywords: ["visión", "alcance", "almacén", "e-commerce", "módulos", "estado", "supabase", "vercel", "github", "redis", "webpay", "flow"]
related: ["01-fundamentos/stack-y-versiones.md", "02-arquitectura/vision-de-arquitectura.md", "08-estado/avance.md"]
source: ["avance-del-proyecto.md (original, en git) §1-§4", "diseno-almacen.md (original, en git) §1", "package.json", ".mcp.json"]
estado: "vigente"
---

# Visión general del proyecto Shop

> **Úsalo cuando:** empiezas a trabajar en el proyecto y necesitas saber qué es, qué existe hoy y qué falta.

## Qué es

**Shop** es el repositorio de una tienda en línea para Chile. La marca y el diseño se llaman **Almacén**: una tienda de objetos para la casa (cerámica, textiles, velas y aromas, y cocina). El diseño busca que el cliente pueda hacer tres cosas: **encontrar el producto, entender cuánto cuesta y cuándo llega, y pagar sin dudas**.

- Mercado: Chile. Moneda: **CLP**, montos enteros. Idioma de la interfaz: **español de Chile**.
- Venta a personas (boleta) y a empresas (factura).
- Se puede comprar como invitado o con cuenta.
- Medios de pago: **Webpay Plus** (tarjetas), **Flow** (otros medios) y **transferencia bancaria** (el pedido queda reservado 48 h).
- Despacho con **Starken** a todo Chile continental, más retiro en el Local Tajamar (Las Condes).

## Estado por capa

**Las fases 0 a 7 están terminadas** (la 7, postcompra y operación, el 28-10-2026) y la tienda está publicada en `https://audazia.dev`. Lo que falta es para abrirla al público: credenciales reales de los pagos, Redis y llave de Resend de producción, y separar la base de datos de prueba. Detalle en [08-estado/avance.md](../08-estado/avance.md) y el [checklist de producción](../07-referencia/checklist-produccion.md).

| Capa | Estado | Dónde está |
|---|---|---|
| Proyecto Next.js 16.4 + React 19.3, idioma, fuentes y tokens de Almacén | ✅ | `src/app/` |
| Formatos chilenos (CLP, RUT, teléfono, fechas) | ✅ | `src/lib/format/` |
| Esquema de base de datos (Supabase/PostgreSQL), conectado a la app | ✅ Con las migraciones de las fases 1 a 7 | `03-base-de-datos/sql/`, `src/lib/supabase/` |
| Design system portado | ✅ | `src/components/ui/` |
| Catálogo (Inicio, Listado, Ficha, búsqueda, *Los más vendidos*) | ✅ | `src/app/(tienda)/` |
| Carro (Zustand + `cart_items`, cupones) | ✅ | `src/store/`, `src/lib/cart/` |
| Cuenta (Ingresar, Crear cuenta, invitado, Mis pedidos, Direcciones, Favoritos, Datos personales) y checkout | ✅ | `src/app/(tienda)/`, `src/app/(checkout)/` |
| Pagos (Webpay Plus, Flow, transferencia) y cron de vencimiento | ✅ En integración (Webpay) y sandbox (Flow) | `src/lib/payments/`, `src/app/api/` |
| Correos (Resend) | ✅ | `src/lib/email/` |
| Reseñas | ✅ | Ficha |
| Administración mínima (pedidos y alertas de pago) | ✅ | `src/app/admin/` |
| Redis (rate limiting y locks de pago) | ✅ En el código, fail-open. ⏳ Sin Redis en producción | `src/lib/redis.ts`, `src/lib/rate-limit.ts` |
| Boleta o factura electrónica | ⏳ Sin proveedor (D-012) | — |
| Administración del catálogo (productos, stock, cupones) | ⏳ Sin diseño | — |

Leyenda: ✅ implementado · ⏳ pendiente.

## Módulos funcionales

| Módulo | Qué cubre | Tablas principales | Pantallas |
|---|---|---|---|
| Catálogo | Categorías, marcas, productos, variantes, imágenes, búsqueda | `categories`, `brands`, `products`, `product_variants`, `product_images`, vista `product_catalog` | Inicio, Listado, Ficha, Sin resultados |
| Carro | Carro en el cliente y en la base de datos, favoritos | `carts`, `cart_items`, `wishlist_items` | Carro, drawer del carro, Carro vacío |
| Checkout | Contacto, despacho, pago, documento tributario | `orders`, `order_items`, `coupons`, `coupon_redemptions` | Checkout (+ estados) |
| Pagos | Webpay Plus, Flow, transferencia | `payments` | Procesando, Rechazado, Transferencia pendiente, Confirmación |
| Cuenta | Login, registro, direcciones, pedidos | `profiles`, `addresses`, `orders` | Ingresar, Mis pedidos, Detalle de pedido |
| Inventario | Stock por variante y movimientos | `product_variants.stock`, `inventory_movements` | Stock bajo / Sin stock en Ficha y Listado |
| Opiniones | Reseñas de compradores | `reviews` | Opiniones en la Ficha |
| Contenido | Páginas informativas (despacho, cambios) | — | Contenido, 404 |
| Administración | Pedidos (confirmar transferencias, preparar, enviar, entregar, anular) y alertas de pago, para el rol `admin` | `profiles.role`, `payment_alerts`, `order_events` | AdminPedidos, AdminPedido, AdminAlertas. El catálogo, **sin diseño** |

## Servicios externos

| Servicio | Para qué | Cómo lo usa un agente |
|---|---|---|
| **Supabase** (PostgreSQL, Auth, Storage) | Base de datos, usuarios, imágenes | MCP `supabase` (proyecto `nswchmyzgcutyehhuche`, ver `.mcp.json`) |
| **Vercel** | Hosting, Vercel Cron (`vercel.json`), DNS de `audazia.dev` | MCP `vercel` (plan Hobby, con cron diario; el dueño planea pasar a Pro). Proyecto `shop`, publicado en `audazia.dev` desde el 25-10-2026 |
| **GitHub** | Repositorio `Luckillash/shop` (público, rama `main`) | MCP `github` (issues, PRs, ramas, commits) |
| **Redis** | Rate limiting, locks de pago y `/api/health`. Producción todavía no tiene Redis (trampa 99) | `REDIS_URL` |
| **Resend** | Correos de pedidos (`pedidos@mail.audazia.dev`) y SMTP de Supabase Auth | `RESEND_API_KEY` |
| **Transbank Webpay Plus** | Pago con tarjeta | MCP `transbank` (ambiente de integración) + documentación en `../transbank-mcp/documentación/` (relativa a `shop/`) |
| **Flow** | Pago con otros medios | MCP `flow` (sandbox) + documentación en `../flow-mcp/documentación/` (relativa a `shop/`) |
| **Starken** | Despacho | Sin integración. Solo aparece en los textos del diseño |

Ver [07-referencia/recursos-externos.md](../07-referencia/recursos-externos.md) para los enlaces y las rutas.
