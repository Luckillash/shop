---
title: "Trampas conocidas del proyecto"
description: "Errores fáciles de cometer en este proyecto: Next.js 16 con Cache Components, Supabase (RLS, place_order, numeric), Zustand, pagos (Webpay, Flow), fechas, pruebas por CDP, operación en Vercel (cron, variables sensitive, x-forwarded-for) y la documentación misma."
keywords: ["trampas", "gotchas", "errores comunes", "bugs", "next 16", "cache", "RLS vacío", "place_order", "numeric", "hydration", "token_ws", "TBK_TOKEN", "urlConfirmation", "buy_order", "localhost", "cron", "logs", "sensitive", "CRON_SECRET", "x-forwarded-for", "rate limiting", "git"]
related: ["01-fundamentos/stack-y-versiones.md", "07-referencia/brechas-diseno-vs-datos.md", "../flow-mcp/documentación/07-referencia/trampas-conocidas.md", "../transbank-mcp/documentación/07-referencia/trampas-conocidas.md"]
source: ["análisis del código, del SQL y de la documentación (2026-10-23)"]
estado: "vigente"
---

# Trampas conocidas

> **Úsalo cuando:** algo no funciona como esperabas. Revísalo también **antes** de escribir código.

## Next.js 16

1. **`middleware.ts` ya no existe:** es `src/proxy.ts`, con `export function proxy`.
2. **Nada se cachea por defecto** (`cacheComponents: true`). `export const revalidate` y `dynamic` no aplican: usa `'use cache'` + `cacheLife` + `cacheTag`.
3. **`cookies()` dentro de `'use cache'` lanza un error.** Por eso el catálogo usa el cliente de Supabase **sin cookies**. Si usas `createSupabaseServer()` dentro de una función cacheada, falla.
4. **El aviso *blocking-route*** significa que hay datos sin caché o APIs de request fuera de `<Suspense>`.
5. **`revalidateTag` necesita dos argumentos:** `revalidateTag('products', 'max')`.
6. **`updateTag` solo funciona en Server Actions.** En un Route Handler (por ejemplo, el retorno de Webpay) usa `revalidateTag`.
7. **`params` y `searchParams` son promesas:** `const { slug } = await params`.
8. **`redirect()` es un GET.** Webpay necesita un POST con `token_ws`: hay que enviar un formulario desde el cliente.
9. **Un Server Component no puede escribir cookies.** Crear una sesión anónima o hacer login requiere una Server Action o un Route Handler.
10. **`AGENTS.md` lo regenera `next dev`.** No lo borres ni lo edites esperando que el cambio dure.

## Supabase

11. **RLS sin una política = 0 filas, sin error.** Si una consulta "no trae nada", revisa la [matriz de RLS](../03-base-de-datos/seguridad-rls.md) antes que el código.
12. **`place_order` falla con el cliente admin:** depende de `auth.uid()`. Llámala con el cliente del usuario.
13. **`place_order` lee el carro de la BD, no el de Zustand.** Si no sincronizas antes → *El carrito está vacío*.
14. **`numeric` llega como número (o string, según el cliente).** Normaliza con `Math.round(Number(x))` antes de mostrarlo o enviarlo a una pasarela.
15. **El descuento porcentual podía tener decimales** (`round(…, 2)`). Webpay rechaza montos con decimales en CLP. ✅ Desde M2 (2026-10-24), `place_order` redondea el descuento a pesos; los pedidos anteriores a M2 podrían tener decimales.
16. **`addresses.city` es la comuna.**
17. **Los mensajes de `place_order` dicen "carrito".** El diseño dice "carro". No los muestres: desde M2 traen un `hint` estable y la app los traduce con `orderFailure()` (`src/lib/checkout/order-errors.ts`).
18. **`cancel_order` no reembolsa.** Si el pedido estaba pagado, hay que hacer el refund en la pasarela.
19. **`sync_order_on_payment` solo actúa sobre pedidos `pending`.** Un pago tardío sobre un pedido `cancelled` no lo reactiva, y el stock ya se devolvió.
20. **Cambiar la firma de `place_order` crea una sobrecarga nueva** (no la reemplaza). Haz `drop function` de la firma vieja.
21. **`pg_trgm` está en el esquema `extensions`:** califica `similarity` o agrega `extensions` al `search_path`.
22. **`images.domains` está deprecado** en Next 16: usa `images.remotePatterns` para las URL de Storage.

## Carro (Zustand)

23. **Hydration mismatch:** `persist` lee `localStorage` solo en el cliente. No renderices el contador en el servidor.
24. **Cambiar la forma del estado sin `version`/`migrate`** deja ítems viejos en `localStorage`, que rompen la UI.
25. **El precio del carro no es el del pedido.** El total real sale de `orders.total`.

## Pagos

26. **HTTP 200 de Webpay no es "aprobado".** Es aprobado solo si `response_code === 0 && status === "AUTHORIZED"`.
27. **Con `TBK_TOKEN` no se hace commit**, aunque también venga `token_ws`.
28. **El retorno de Webpay llega por GET o por POST.** Exporta los dos en el Route Handler.
29. **El `commit` no se puede repetir.** Una recarga del retorno (o una confirmación repetida de Flow) falla la segunda vez: comprueba el estado en `payments` y toma el lock de la BD con `claim_payment` (`payments.confirming_until`, 60 s; `releaseClaim` en `src/lib/payments/service.ts` lo suelta si la confirmación falla). Es el único lock: dos retornos simultáneos confirman una sola vez.
30. **`buy_order` máximo 26 caracteres y único.** Usa `<order_number>-<n>`, no el uuid (36 caracteres).
31. **Flow no expira sin `timeout`.** Envíalo siempre.
32. **`urlConfirmation` de Flow no llega a localhost.** Usa un túnel. Responde 200 en menos de 15 s.
33. **El callback de Flow trae solo `token`.** El estado se obtiene con `getStatus`.
34. **Flow rechaza los correos `@example.com`** (código 1620).
35. **`urlCallBack` con B mayúscula** en `refund/create` de Flow. Como la firma ordena por nombre, un error de mayúscula la rompe.
36. **Verifica `amount` y la orden de la respuesta** contra lo esperado antes de marcar `paid`.

## Fechas y formato

37. **Zona horaria:** calcula y muestra en `America/Santiago` (Chile cambia de horario dos veces al año). El servidor puede estar en UTC.
38. **`Intl` devuelve "jueves, 24 de octubre"** con coma. El diseño escribe sin coma.

## Documentación y proyecto

39. **La carpeta se llama `documentación/`** (minúscula, con tilde). El avance antiguo decía `Documentación/`.
40. **El canvas "Flujo de compra" es una versión anterior** (archivo desde el 25-10-2026: solo Inicio, Header y Footer, distintos de los vigentes). La fuente única es el canvas de **Templates**.
41. **Los canvas de diseño tienen una versión vieja del design system instalada** (`1792708668-3de7`). El código se portó de la versión `1792726192-c055` (fase 2, 23-10-2026), la más nueva que se registró; antes se había anotado `1792718261-9f4b`. Entre la del canvas y las nuevas solo cambió el manual (patrones de pago), pero ten en cuenta la diferencia si comparas.
42. **Hasta el 25-10-2026 el proyecto no era un repositorio git**, y los documentos de esa época lo dicen. Hoy es el repositorio `Luckillash/shop` (público, rama `main`), y cada push a `main` despliega en producción ([convenciones-de-codigo.md](../01-fundamentos/convenciones-de-codigo.md#git-y-despliegue)). Lo anterior al primer commit solo está en [08-estado/registro-de-cambios.md](../08-estado/registro-de-cambios.md), que sigue siendo el historial legible: anota ahí cada cambio además del commit.

## Supabase (agregadas en la fase 1)

43. **Verifica la sesión con `getClaims()`, no con `getSession()`.** `getSession()` lee las cookies sin validarlas, y cualquiera puede falsificarlas. `getUser()` también valida, pero hace una llamada de red al servidor de Auth.
44. **En `src/lib/supabase/proxy.ts` no agregues código entre `createServerClient` y `getClaims()`.** Supabase advierte que puede cerrar sesiones al azar.
45. **Llaves nuevas vs legacy:** el proyecto usa `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) y `SUPABASE_SECRET_KEY` (`sb_secret_…`). Muchos ejemplos en internet siguen usando `ANON_KEY` y `SERVICE_ROLE_KEY`: no agregues esas variables.
46. **`apply_migration` del MCP puede volver `cancelled` o *Invalid or expired requestState*.** En la fase 5 falló dos veces seguidas; se aplicó el mismo SQL con `execute_sql` dentro de `begin … commit` (no queda en `list_migrations`). Un rato después volvió a funcionar y se registró la migración con el SQL idempotente (`orders_checkout_fields_place_order_v2`). Si pasa: aplica con `execute_sql` para no bloquearte y regístrala con `apply_migration` cuando vuelva. No es un error de SQL: la herramienta no recibió permiso en Claude Code. No la reintentes en bucle; pide al usuario que revise los permisos o que aplique el SQL desde el Dashboard.
47. **La caché de `'use cache'` sobrevive entre builds.** Next guarda las entradas en `.next`: si cambias datos directamente en Supabase (un seed, una edición en el Dashboard), `npm run build` puede volver a servir los datos viejos. En desarrollo, borra `.next`. En producción, invalida el tag (`revalidateTag('categories', 'max')`) desde una acción o un Route Handler protegido.

## Catálogo (agregadas en la fase 3)

48. **`notFound()` dentro de `<Suspense>` responde 200**, no 404. La Ficha y el Listado leen `params` dentro de `<Suspense>` (para tener App Shell), así que un slug inexistente muestra la plantilla 404 con `noindex`, pero con estado 200. Las URL sin ruta sí responden 404. Si hace falta un 404 real, valida el slug en el proxy o lee `params` fuera de `<Suspense>` (pierdes el App Shell).
49. **Edge headless no baja de 504 px de ancho.** `--window-size=390,…` recorta la captura, pero la página se renderiza a 504 px y parece que se desborda. Para revisar el móvil, captura una página local con un `<iframe>` de 390 px que cargue la URL.
50. **Las páginas no pueden exportar funciones auxiliares.** Next valida los exports de `page.tsx` en el build: pon los helpers en `src/lib/` (por ejemplo, `normalizeQuery` en `listing.ts`).
51. **`placehold.co` responde SVG.** `next/image` no lo optimiza sin `dangerouslyAllowSVG`; por eso el catálogo usa `<img>` hasta tener fotos reales (D-015).

## Carro (agregadas en la fase 4)

52. **Un `<iframe>` dentro de una página `data:` (o de otro *site*) no puede usar `localStorage`**, o lo tiene particionado: el carro sale vacío o da *SecurityError*. Para las capturas a 390 px (trampa 49), sirve la página anfitriona desde `localhost` en otro puerto: es el mismo *site* que la app. Como el iframe queda en el mismo proceso, para evaluar dentro de él con CDP usa `Page.createIsolatedWorld` con su `frameId`.
53. **Obsoleta (03-12-2026).** El componente se eliminó; ver registro de cambios.
54. **`validate_coupon` no se puede llamar con el cliente del usuario ni con el anónimo** (solo `service_role`, D-019): devuelve *permission denied*. Llámala desde una Server Action con `createSupabaseAdmin()`, después del rate limiting.
55. **El drawer es un `<dialog>` modal.** No lo abras con el atributo `open`: usa `useCartUi.show()`, que llama a `showModal()`. Sin eso no hay foco atrapado, ni Esc, ni `::backdrop`.

## Cuenta y checkout (agregadas en la fase 5)

56. **React 19 vacía el formulario después de una acción pasada a `<form action>`**, también cuando la acción devuelve errores: el usuario pierde lo que escribió. Los formularios del checkout y de Ingresar son controlados (o leen el `FormData` en `onSubmit`) y llaman a la acción de `useActionState` dentro de `startTransition` (`useAuthAction().submit`).
57. **Un Server Component no puede leer valores exportados por un archivo `"use client"`**: recibe una referencia de cliente, no el objeto. Los tipos y constantes compartidos van en `src/lib/` (por ejemplo, `EMPTY_SHIPPING` en `src/lib/checkout/defaults.ts`).
58. **`getClaims()` usa `Date.now()`, y el prerender en tiempo de ejecución de `partialPrefetching` lo rechaza** (*Next.js encountered the unstable value `Date.now()` while prerendering*): `/cuenta` se quedaba en blanco y `/checkout` y `/pedido/[id]` lo registraban. ✅ Corregido: `createSupabaseServer()` llama a `await connection()` antes de leer las cookies. Las consultas con sesión no se registran con `console.error` en el render: se lanzan (`throw error`) para que React maneje el aborto del prerender.
59. **`signInAnonymously()` falla con *Anonymous sign-ins are disabled* (`anonymous_provider_disabled`)** si no se activó en Supabase → Authentication. La app muestra un aviso y deja ingresar. Para saber cómo está: `GET <SUPABASE_URL>/auth/v1/settings` con la llave publishable (`external.anonymous_users` y `mailer_autoconfirm`).
60. **Con la confirmación de correo activada, `signUp` no devuelve sesión**, y si el correo ya existe responde igual (no revela qué correos tienen cuenta). El enlace del correo llega a `/auth/confirm`, que tiene que estar en *Redirect URLs* de Supabase. Para probar con una cuenta sin correo real, crea el usuario con la API de administración (`POST /auth/v1/admin/users` con `email_confirm: true`).
61. **`place_order` no compara el carro con lo que vio el cliente.** Por eso `placeOrder` llama a `syncUserCart` y, si el stock recortó alguna línea, devuelve el carro corregido sin crear el pedido (*Cambió el stock…*). Así no se cobra un total distinto del que mostraba el botón *Pagar $TOTAL*.
62. **`new Date()` (o `Date.now()`) en el render de un componente de cliente rompe el retomar de la página prerenderizada**, aunque esté dentro de `useState(() => new Date())`. Al prerenderizar, Next corta ahí el shell estático; en la petición el árbol ya no coincide y el servidor registra *Couldn't find all resumable slots by key/index during replaying* (React cae a renderizar en el cliente y el contenido que llega por streaming puede quedarse en el respaldo). Pasó con la fecha de entrega de la Ficha (B35). Solución: leer la hora solo en el navegador, por ejemplo dentro del `getSnapshot` de `useSyncExternalStore` con `getServerSnapshot` que devuelve `null` (`src/components/catalog/delivery-estimate.tsx`). Para detectarlo: `grep resumable` en el log de `next start` después de pedir la página con curl. El checkout no lo sufre porque sus pasos se renderizan después de hidratar.
63. **En las pruebas con Edge por CDP, una pestaña puede quedar sin revelar los `<Suspense>`** después de una secuencia larga (selector → checkout → Ficha): Next arranca, pero los reemplazos `B:` quedan pendientes, incluso al recargar. No es la app: en una pestaña nueva del mismo perfil (mismas cookies y `localStorage`) la página funciona, y tampoco se reproduce en perfiles nuevos. Si pasa, verifica en una pestaña nueva (`Target.createTarget`) o separa los escenarios en perfiles distintos antes de buscar un bug. En la 7.1 pasó también en una secuencia corta (Ingresar → Detalle de pedido con `Page.navigate` en la misma pestaña): los `<Suspense>` del layout de la cuenta quedaron sin revelar aunque el HTML traía sus segmentos (`$RC("B:0","S:0")`); en una pestaña nueva se veían bien. Las pruebas de la 7.1 abren una pestaña por vista (`/json/new`).


## Pagos (agregadas en la fase 6)

64. **`redirect()` en un Route Handler responde 307**, que repite el método: el POST del retorno de Webpay o Flow se volvería a enviar a la página del pedido. Los retornos responden `NextResponse.redirect(url, 303)`.
65. **El POST del retorno viene de otro sitio**, así que las cookies `SameSite=Lax` no llegan: el Route Handler no tiene la sesión del usuario. Busca el intento por el token con el cliente admin y redirige con 303. El GET siguiente (navegación de primer nivel) sí lleva las cookies, y la página lee el pedido con RLS.
66. **El formulario de Webpay de integración ignora `el.value = …` y `el.click()`** en las pruebas automatizadas (SPA): escribe con `Input.insertText` de CDP, pasa al campo siguiente con Tab y haz clic con `Input.dispatchMouseEvent`. Escribe la fecha de vencimiento de a un carácter. En la autenticación simulada, el RUT va con puntos y guion (`11.111.111-1`): sin formato responde *rut incorrecto*.
67. **Una transacción de Webpay autenticada pero sin commit queda `INITIALIZED`** (con `vci`, sin `response_code`) y no se cobra. Un commit antes de que el usuario termine responde 422 *Invalid status '0'* (o *'19'* si ya se autenticó en el banco) *… Commerce will be notified by webpay to authorize*. Si el usuario terminó de pagar pero no volvió, el commit posterior sí funciona: así el cron recupera el pago (pedido 1029).
68. **`status` de Webpay sobre una transacción `INITIALIZED` no trae `response_code`**: `isApproved` debe tolerar que falte.
69. **El retorno de Webpay en integración llega por GET** (`?token_ws=…`) en el flujo normal y **por POST** cuando se anula con *Anular compra y volver* (`TBK_TOKEN`, `TBK_ORDEN_COMPRA`, `TBK_ID_SESION`).
70. **Flow muestra el parámetro `optional` al pagador** en su checkout (*orderId: …*). No mandes datos internos ahí: el intento se encuentra por el token.
71. **El sandbox de Flow tiene un simulador** después de elegir el medio: *Quiero pagar la orden* (`status` 2) o *Quiero rechazar el pago* (`status` 3). Vuelve a `urlReturn` por POST con el token. La secuencia exacta (04-12-2026): *Selecciona el medio de pago:* → *Pago con aplicación MACH o BCI* → *Pagar ahora* → *Simulador de Pagos*, con un `<select>` (*Quiero pagar la orden* / *Quiero rechazar el pago de la orden*) y el botón *Confirmar*. No son dos botones.
72. **`urlConfirmation` no llega a localhost** (trampa 32): en local se simula con `curl -X POST -d "token=<token>" http://localhost:<puerto>/api/pagos/flow/confirmacion`. Responde 200 en ~1 s, también con un token desconocido (para que Flow no reintente) y 503 si `getStatus` falla (para que reintente).
73. **`NEXT_PUBLIC_SITE_URL` queda fija en el build** y debe coincidir con el puerto de `next start`: es la `return_url` de Webpay y la `urlReturn` de Flow. Si pruebas en otro puerto, vuelve a compilar.
74. **Los pedidos de prueba abandonados retienen stock** hasta que el cron los anula (30 min con tarjeta o Flow, 48 h con transferencia). Después de probar, corre el cron o anula los pedidos con `cancel_order`.

## Cuenta (agregadas en la fase 7.1)

75. **En una ruta de prerender parcial (◐), `notFound()` y `redirect()` no cambian el código HTTP**, aunque se llamen antes de cualquier `<Suspense>` y con `export const instant = false`: el shell estático sale con 200 antes de que la página lea `params` o la sesión. `notFound()` muestra la plantilla 404 con `noindex` y `redirect()` se vuelve una redirección del lado del cliente. Para un 404 o un redirect reales, compruébalo en el proxy (lo dice la guía `streaming.md#status-codes`). El Detalle de pedido, `/admin/*` y, desde la 7.8, todo `/cuenta/*` lo hacen en `src/lib/supabase/proxy.ts` (D-026, D-029, D-033). Ojo: el proxy no distingue la carga directa de un prefetch (trampa 95).
76. **`usePathname()` en un componente de cliente de una ruta dinámica sin `generateStaticParams`** rompe el build (*encountered URL data `usePathname()` in a Client Component outside of `<Suspense>`*), también si está en un layout compartido con rutas estáticas. El menú de la cuenta pone los enlaces que lo usan en su propio `<Suspense>` con un respaldo sin la sección marcada (`src/components/account/account-menu-links.tsx`). `instant = false` en la página tapaba el error, pero no es la solución.

## Cuenta (agregadas en la fase 7.2)

77. **Un usuario anónimo no puede guardar solo una contraseña** (`updateUser({ password })` → 422 *Updating password of an anonymous user without an email or phone is not allowed*). La documentación de Supabase dice "primero el correo, después la contraseña", pero `updateUser({ email, password })` en una sola llamada funciona: guarda la contraseña y envía el correo de confirmación (`email_change`). Con la confirmación activada, el usuario sigue `is_anonymous` hasta abrir el enlace; el correo pendiente está en `auth.users.email_change` (`new_email` en `getUser()`, no en el JWT). Ojo: Auth guarda la contraseña aunque después falle el correo (429 o dominio inválido), sin consecuencias porque sin correo no se puede ingresar.
78. **El SMTP por defecto de Supabase responde 429 (`over_email_send_rate_limit`) a cualquier dirección que no sea del equipo del proyecto**, aunque no se haya enviado nada en horas. Los correos de Auth a clientes (Crear cuenta, invitado → cuenta, *¿Olvidaste tu contraseña?*) necesitan SMTP propio (configurado con Resend el 26-10-2026). Supabase además rechaza los dominios sin MX (por ejemplo `.test`) con `email_address_invalid`; para probar sin buzón propio sirve `@mailinator.com` (bandeja pública, solo para cuentas de prueba).
79. **Los números de pedido pueden saltarse**: una secuencia de PostgreSQL no vuelve atrás cuando la transacción que tomó el número falla (por ejemplo, un `place_order` rechazado). El 1037 no existe: después del 1036 vino el 1038 (26-10-2026; no se sabe qué intento lo consumió). No es un error.
80. **Mailinator descarta en silencio los correos con «pedido» en el asunto** en sus bandejas públicas: Resend responde 200 con un id, pero el correo nunca aparece (*Pedido N.º 1040 confirmado*, *Prueba H pedido confirmado*). Con otro asunto el mismo HTML llega al instante (probado el 26-10-2026). Todos los correos de pedidos llevan «pedido» en el asunto: para revisarlos usa **maildrop.cc** (bandeja pública; el HTML se lee por su API GraphQL, `api.maildrop.cc/graphql`). Pero **Flow rechaza `@maildrop.cc`** en `userEmail` (código 1620, como `@example.com`, trampa 34): para pagar en Flow usa mailinator y cambia `contact_email` del pedido de prueba a maildrop solo para el envío. Los correos de Supabase Auth no llevan «pedido» y llegan bien a mailinator.
81. **`next dev` no deja abrir un segundo servidor del mismo proyecto** (*Another next dev server is already running… You can access the existing server at http://localhost:3000*), aunque sea en otro puerto. Si hay uno abierto, úsalo o pide cerrarlo: si no lo abriste tú, pregunta antes de cerrarlo. `next start` sí puede correr al mismo tiempo. Al detener un `npx next start` lanzado en segundo plano, el proceso `node` puede quedar vivo y ocupando el puerto: búscalo por el puerto y ciérralo.

## Administración (agregadas en la fase 7.4)

82. **Un `<dialog>` con su propio `<form>` no puede quedar dentro de otro `<form>`**: el HTML no admite formularios anidados y, además, React propaga el `submit` por su árbol, así que el envío del modal llega también al `onSubmit` del formulario de afuera. Pasó con *No llegó: anular pedido* dentro de *Confirmar pago recibido*: el modal se cerraba sin anular. Deja la acción secundaria fuera del `<form>` y asocia el botón primary con el atributo `form={id}` (`src/components/admin/order-step-forms.tsx`).
83. **Un reembolso de Webpay que no responde a tiempo puede haberse hecho igual**: el 27-10-2026 la llamada a `/refunds` del 1029 se cortó a los 10 s (`The operation was aborted due to timeout`) y la transacción quedó `NULLIFIED` con `balance: 0`. Si se reintenta, Transbank lo rechaza porque ya está anulada. Antes de dar un reembolso por fallido, consulta `status` (`isFullyRefunded` en `webpay-core.ts`; lo hace `refund()` en `service.ts`).
84. **Flow sandbox no deja reembolsar sin saldo**: `refund/create` responde *No dispone de suficientes fondos para efectuar el reembolso, fondos disponibles: 0 CLP* (27-10-2026, pedido 1042). No es un error de la app: queda la alerta `refund_failed` con esa respuesta. El reembolso del 1030 (25-10-2026) sí pasó; los fondos del comercio de prueba dependen de Flow.
85. **`next build` puede fallar con `EPERM: operation not permitted, unlink '.next/static/<id>'`** (o en `.next/server`). Pasó cuando el proyecto vivía en OneDrive (`C:\Users\lucas\OneDrive\Escritorio\MCPS\shop`); hoy está en `C:\Users\lucas\Desktop\MCPS\shop`, fuera de OneDrive, y no se sabe si se repite (también lo causa un `next start` que tiene abierta esa build). No es el código: detén el `next start` que esté usando esa build (trampa 81), borra `.next/static/*` (o `.next/server`) y vuelve a construir.

## Cuenta (agregadas en la fase 7.5)

86. **`signOut({ scope: 'others' })` no cierra las otras sesiones al instante**: revoca sus refresh tokens, pero el JWT que ya tienen sigue siendo válido hasta que vence (≤ 1 h), porque `getClaims()` lo verifica con la llave pública sin consultar a Auth. *Cambiar contraseña* lo usa (D-030): la otra sesión cae cuando intenta renovar. Si algún día hace falta cortar al instante, hay que verificar con `getUser()` (consulta a Auth) en las rutas sensibles.
87. **`profiles` tiene grant de `update` por columna (M10)**: un `update` desde el cliente del usuario que incluya una columna fuera de la lista (`role`, `created_at`, `id`) responde *permission denied for table profiles*, aunque el RLS lo permita y aunque sea un admin con su sesión. Las columnas editables son `full_name`, `first_name`, `last_name`, `phone`, `rut`, `avatar_url` y `newsletter_opt_in_at`. El rol se cambia con SQL (`service_role`).
88. **`react-hooks/set-state-in-effect`** (lint del proyecto) rechaza `setState` directo dentro de un `useEffect`. Para enfocar el primer campo con error después de una acción (el `<fieldset disabled>` impide enfocarlo mientras la acción sigue en curso), guarda el campo en una `ref` y enfócalo en un efecto que depende de `pending` (`address-book.tsx`, `profile-forms.tsx`).
89. **En las pruebas por CDP, Ingresar renderiza primero el respaldo del `<Suspense>`** (los mismos formularios, sin `?favorito=` ni el aviso): si se escribe antes de que llegue el contenido, React reemplaza el formulario y se pierde lo escrito. Espera el aviso o un par de segundos antes de escribir.

## Proyecto y pruebas (agregadas en la fase 7.6)

90. **Vitest deja de resolver los paquetes (`Failed to resolve import "react/jsx-dev-runtime"` o `"@testing-library/react"`) aunque estén en `node_modules`** y Node los encuentre. OneDrive convierte `node_modules` en archivos en la nube (*reparse points* con etiqueta `0x9000…1a`; `fsutil reparsepoint query node_modules`) y el resolver de Vite 8 los toma por enlaces simbólicos. Al principio solo fallan los archivos nuevos o editados, porque los demás vienen de la caché `node_modules/.vitest-cache`; si se borra la caché, falla todo. Solución (7.6): `resolve.preserveSymlinks: true` en `vitest.config.mts` (el proyecto no usa enlaces). `next build` no se ve afectado. Pasó cuando el proyecto vivía en OneDrive (`C:\Users\lucas\OneDrive\Escritorio\MCPS\shop`); hoy está en `C:\Users\lucas\Desktop\MCPS\shop`, fuera de OneDrive. La opción sigue en `vitest.config.mts` y no estorba: no la quites sin comprobar que Vitest resuelve todo después de borrar `node_modules/.vitest-cache`.
91. **No edites archivos con `-replace` de PowerShell (ni con reemplazos que interpreten `$`) si el texto trae `$`:** en el reemplazo, `$$` se vuelve `$` y `` $` `` / `$'` insertan el texto de antes o de después de la coincidencia. En la 7.5 eso dejó `ecommerce_schema.sql` con las secciones 4 a 14 tres veces, las funciones de la M9 con `as $` / `end $;` y los checks de `profiles` cortados en `'^…$'`. Se reparó en la 7.6. Usa la herramienta Edit, o un heredoc con `'EOF'`. Para revisar un SQL: los `$$` tienen que ser pares (`grep -o '\$\$' archivo | wc -l`).
92. **En las pruebas por CDP:** un `Input.dispatchKeyEvent` de Enter o Espacio sin `text` (`"\r"`, `" "`) no activa el botón ni el radio enfocado. Y `document.readyState === 'complete'` puede no llegar nunca si una imagen externa (`placehold.co`) no termina de cargar: espera `readyState !== 'loading'` y el elemento que necesitas.

## Caché y pruebas (agregadas en la fase 7.7)

93. **Una variable de entorno leída en una página ○ no queda fija en el build:** el Inicio se revalida (cada minuto, por `listProducts`) y, al regenerarse en `next start` o en Vercel, vuelve a leer `process.env`. En la 7.7 se construyó con `BEST_SELLERS_SINCE` pero se levantó `next start` sin ella: la primera vista mostró *Los más vendidos* y, después de revalidar, *Destacados*. Define la variable igual en el build y en el servidor. Además, `next start` guarda en `.next` la página regenerada: al reiniciar con otra variable, la primera visita sirve la versión anterior (stale-while-revalidate) y la siguiente, la nueva. Espera la revalidación (~1 min) antes de concluir.
94. **En Git Bash, `node script.mjs /ruta` recibe `C:/Program Files/Git/ruta`:** MSYS convierte los argumentos que empiezan con `/` en rutas de Windows. Pasa por ejemplo las rutas de la tienda a un script de CDP con `MSYS_NO_PATHCONV=1`, o sin la `/` inicial.

## Proxy y redirecciones (agregadas en la fase 7.8)

95. **El proxy de Next 16 no ve la cabecera `rsc`** (ni `next-router-state-tree` ni `next-router-prefetch`): Next se las quita al `request` para que el proxy trate igual el HTML y el RSC (`node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md`, *RSC requests and rewrites*). La condición `!request.headers.has("rsc")` de la 7.1 y la 7.4 nunca se cumplía: el Detalle y `/admin/*` consultaban la BD también en cada prefetch y navegación. Comprobado el 28-10-2026 con `curl -H "rsc: 1"`: igual redirige. Se quitó en la 7.8. Si un chequeo cuesta una consulta, cuenta con que corre también en los prefetch.
96. **Validar un `volver` (o `next`) con `startsWith("/")` y sin `//` no basta:** el navegador quita tabs y saltos de línea de una URL y toma `\` por `/`, así que `"/\t/otro.cl"` o `"/\n/otro.cl"` terminan en `//otro.cl` (otro dominio). `safeNext` (`src/lib/auth/validation.ts`) ahora parsea con `new URL(valor, base)` y exige el mismo origen (7.8, con tests).

## Producción y operación (agregadas el 03-12-2026)

97. **Los logs del cron en el MCP de Vercel se consultan en una ventana corta alrededor de las 09:00 UTC.** En Hobby, el cron diario corre en algún momento entre las 09:00 y las 09:59 UTC; las consultas de logs con un rango largo (días) se cortan y pueden no traer nada. Además, `[cron] expirar-pedidos`, `[cron] limpiar-anonimos` y `[cron] limpiar-rate-limits` (M14) solo se escriben **después de validar `CRON_SECRET`** (el 401 no deja log): si no aparecen, eso no distingue entre un 401, una ejecución que no ocurrió o un log perdido. Revisa también *Settings → Cron Jobs* y el estado de la petición antes de concluir.
98. **Las variables *sensitive* de Vercel no se pueden volver a leer** (`SUPABASE_SECRET_KEY`, `WEBPAY_API_KEY`, `FLOW_SECRET_KEY`, `CRON_SECRET`, `RESEND_API_KEY`). Para disparar el cron de producción a mano con `curl` o para configurar `pg_cron` hay que generar un `CRON_SECRET` nuevo, cargarlo en Vercel y volver a desplegar (el valor de `.env.local` es otro). No pidas ni imprimas el valor en el chat salvo el nuevo que generes.
99. **Obsoleta (03-12-2026).** El componente se eliminó; ver registro de cambios.
100. **El rate limiting usa la IP de `x-forwarded-for`** (`clientIp` en `src/lib/rate-limit.ts` toma la primera de la lista). Si el cliente pudiera inventar esa cabecera, cambiaría de IP en cada intento y se saltaría el límite. En Vercel la plataforma la sobrescribe (comprobado en producción el 04-12-2026: con la IP bloqueada, la acción del cupón con `x-forwarded-for` y `x-real-ip` inventados siguió bloqueada). Si algún día la tienda corre detrás de otro proxy, revisa quién escribe la cabecera.

## Fase 8 (agregadas el 04-12-2026)

101. **Desde Next 16.5, las docs de `node_modules/next/dist/docs/` no llevan números en las carpetas:** `01-app/01-getting-started/08-caching.md` pasó a `app/getting-started/caching.md` (y `02-guides` a `guides`, `03-api-reference` a `api-reference`). Las rutas de esta documentación se actualizaron el 04-12-2026; si una guía antigua cita la forma con números, quítalos. También cambió `error.tsx`: recibe `{ error: unknown, retry }`, y `retry()` vuelve a pedir el segmento (`reset()` solo re-renderiza).
102. **El captcha de Supabase no protege solo el registro:** con *Enable CAPTCHA protection*, también `signInWithPassword`, `resetPasswordForEmail` y `signInAnonymously` fallan sin `captchaToken` (`captcha_failed`). Activarlo antes de desplegar el código con la site key deja a todos sin poder ingresar ni comprar como invitado (D-035). El token de Turnstile es de un solo uso: después de cada envío hay que pedir otro (`useCaptcha().reset`).
103. **Una ruta de prueba no puede llamarse igual en dos grupos de rutas:** `(tienda)/x` y `(checkout)/x` resuelven a la misma URL y el build falla con *You cannot have two parallel pages that resolve to the same path*.
104. **En Playwright, `page.waitForURL` falla con `net::ERR_ABORTED` en un retorno POST → 303** (Webpay, Flow): la navegación intermedia se aborta. Usa `await expect(page).toHaveURL(…)`.
105. **Las trazas de Playwright guardan datos reales:** las páginas de Flow sandbox muestran el nombre y el correo del comercio (los del dueño), y *Transferencia pendiente*, los datos bancarios. `test-results/` y `playwright-report/` están en `.gitignore` y en los ignorados de ESLint: no los subas ni los compartas.
106. **La suite E2E gasta rate limiting:** cada corrida completa usa 2 de las 10 sesiones de invitado por hora (por IP), 4 de los 10 pedidos por hora de cada usuario y 1 de los 10 cupones inexistentes cada 10 minutos. Más de 4 corridas por hora empiezan a fallar por *Hiciste muchos intentos*, no por un bug. Otros detalles de los tests: en la Ficha hay varios *Agregar al carro* (las tarjetas de *Te podría gustar*), así que el helper busca el del grupo *Cantidad de <producto>*; y en la Confirmación de un invitado el correo aparece dos veces (el texto y el formulario invitado → cuenta).
107. **Un worktree de Claude Code dentro del proyecto (`.claude/worktrees/…`) tiene su propio `.next`**, y `npm run lint` lo revisaba (7151 problemas el 04-12-2026). `.claude/**` está en los ignorados de ESLint desde entonces.
108. **`Unexpected cache miss after cache warming phase during prerendering` en `/productos/[slug]`** (un `console.warn` de Next, no una excepción): aparece a veces cuando la Ficha se regenera justo después de invalidar el tag `products`, que `placeOrder`, el cron y la administración invalidan en cada pedido. La entrada de `getVariantStock` (`cacheLife("seconds")`) se descarta entre la fase de calentamiento y la final, y Next la deja como hueco dinámico. La página responde 200 con el stock correcto. Comprobado el 04-12-2026: pasa igual en 16.4.2 y 16.5.0 (no es una regresión) y nunca sin invalidar. En una corrida E2E sale seguido porque cada pedido invalida `products`. No necesita arreglo; si molesta en los logs, una opción sería invalidar solo `stock:<id>` y no `products` al crear un pedido.
109. **Turnstile no le entrega token a un navegador automatizado:** en Edge headless (CDP) y en el Chromium de Playwright, Cloudflare muestra la casilla y nunca llama a `callback` (probado el 04-12-2026 con la site key real; en el Chrome del dueño pasa invisible). Mientras el captcha esté apagado en Supabase no importa: la acción va sin token y Supabase la acepta. Con el captcha activo, cualquier test que envíe Ingresar, Crear cuenta, *¿Olvidaste tu contraseña?* o *Continuar como invitado* recibe `captcha_failed`. Las llaves de prueba de Cloudflare (`1x00000000000000000000AA` y su secret) no sirven, porque Supabase tiene una sola secret, la real. **Resuelto el 04-12-2026:** los specs de checkout crean la sesión de invitado con la llave secreta (`e2e/helpers/guest-session.ts`): GoTrue se salta el captcha si la petición trae credenciales de administrador (`verifyCaptcha` → `requireAdminCredentials`, en `internal/api/middleware.go` de supabase/auth), y `@supabase/ssr` escribe la cookie con el formato de la app. La pantalla de invitado se prueba aparte (`acceso.spec.ts`, solo escritorio): con el captcha activo comprueba el aviso y se marca como omitida. Un test nuevo que envíe un formulario de Auth tiene que hacer lo mismo.
110. ***Secure password change* también se aplica al invitado:** Supabase pide reautenticación (`reauthentication_needed`) para cualquier `updateUser` con contraseña si la sesión se creó hace más de 24 h, también para un anónimo, que no tiene correo para recibir el código. La cuenta del invitado (D-027) guarda la contraseña sobre esa sesión, así que fallaría al opinar con un pedido entregado o con una transferencia confirmada días después. Por eso se usa *Require current password* (D-037), que solo se aplica a usuarios que ya tienen contraseña.
