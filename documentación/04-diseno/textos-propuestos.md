---
title: "Textos y propuestas sin diseño (fase 7)"
description: "Textos que no están en los artboards y que propuso el agente en la fase 7 (Mis pedidos, invitado → cuenta, correos, administración, cuenta, reseñas, Los más vendidos, proxy), con su estado de aprobación por el dueño (T2, T3, T6 aprobados; T10, T12, T14, T17 y T18 por revisar) y las alternativas descartadas."
keywords: ["textos propuestos", "microcopy", "sin diseño", "aprobación", "T10", "T12", "T14", "T17", "T18", "administración", "reseñas", "direcciones", "favoritos", "correos", "mis pedidos"]
related: ["04-diseno/estados-y-mensajes.md", "04-diseno/templates.md", "02-arquitectura/decisiones.md", "06-implementacion/hoja-de-ruta.md", "07-referencia/brechas-diseno-vs-datos.md"]
source: ["pendientes del dueño de la fase 7 (trasladado el 2026-12-03)"]
estado: "vigente"
---

# Textos y propuestas sin diseño (fase 7)

> **Úsalo cuando:** necesitas el texto exacto de una pantalla, aviso o correo que no está en el canvas, o el dueño pide cambiar uno. Si el dueño cambia un texto, actualízalo aquí y en el código, y marca la tarea en la [hoja de ruta](../06-implementacion/hoja-de-ruta.md#tareas-del-dueño).

Los textos definidos por el diseño están en [estados-y-mensajes.md](estados-y-mensajes.md) y en [templates.md](templates.md). Estos los propuso el agente. **Si el dueño no dice nada, quedan así.** Estado: T2, T3 y T6 ✅ aprobados (26-10-2026); T10, T12, T14, T17, T18 y T20 ⏳ por revisar.

**Alternativas descartadas por el dueño** (no volver a proponerlas):
- T2 (7.1): *Falta pagar $X…*, *El pago no se completó a tiempo…*, el plazo del banco en el reembolso, poner la causa antes del monto, *en los últimos 6 meses* con filtro, el estado vacío sin la frase del invitado, *Listo en la tienda* y *Se atrasó un poco…*.
- T3 (7.2): *Confirma tu correo para terminar*, el enlace a *¿Olvidaste tu contraseña?*, *Ya tienes una cuenta* y las versiones con *Tu pedido está confirmado igual* y *crea tu cuenta desde Ingresar*.
- T6 (7.3): el botón *Ver el pedido* o quitar la línea para el invitado en el despacho, la frase *Si no estás…* genérica o solo para Starken, *Nosotros llevamos tu pedido*, *Ya puedes retirar tu pedido*, *en Webpay Plus*, avisar por correo cuando el reembolso esté hecho o mandar el correo solo después del reembolso, *El pago no se completó, así que no se cobró nada* o solo el título, y la nota obligatoria al anular. El *escríbenos* en vez de *respóndenos* sigue atado a T8 (buzón real).

## 7.1 · Mis pedidos y Detalle de pedido

**Estado:** T2 ✅ aprobados (26-10-2026)

Mis pedidos y Detalle de pedido quedaron listos el 25-10-2026 (D-026). Estos textos no están en el canvas: los propuso el agente. Cada uno es una línea en `src/lib/orders/customer-view.ts` o en la página.

| Dónde | Caso | Texto propuesto |
|---|---|---|
| Línea del pedido (B24) | Pago pendiente con tarjeta o Flow | *Paga $21.970 hasta el lunes 26 de octubre a las 09:30* |
| Línea del pedido | Pendiente que ya venció, antes de que el cron lo anule (hasta 10 min con el cron del plan Pro; hasta un día cuando era diario) | *Venció el plazo para pagar. No hicimos ningún cargo* |
| Línea del pedido | Anulado porque venció, con tarjeta o Flow (con transferencia se usa el del diseño: *La transferencia no llegó a tiempo. No hicimos ningún cargo*) | *Venció el plazo para pagar. No hicimos ningún cargo* |
| Línea del pedido | Anulado por el cliente (`cliente`) | *Anulaste el pedido. No hicimos ningún cargo* |
| Línea del pedido | Anulado por la tienda (`tienda`) sin cobro / con cobro y el reembolso todavía pendiente. Si la tienda escribe una nota (`cancel_note`), se muestra la nota | *Anulamos el pedido. No hicimos ningún cargo* / *Anulamos el pedido. Te vamos a devolver $X* |
| Línea del pedido | Anulado con el pago devuelto porque llegó tarde (B13, pedido 1030). El plan decía *Anulado · pago devuelto*: el badge queda *Anulado* y la línea lo explica | *Te devolvimos $11.980 el domingo 25 de octubre: el pago llegó después del plazo* |
| Línea del pedido | En camino con la fecha estimada ya pasada | *Está en camino* |
| Línea del pedido | Entregado en un retiro en tienda | *Retirado el martes 27 de octubre* |
| Mis pedidos | Subtítulo (el diseño dice *6 pedidos en los últimos 6 meses*, pero no se filtra por fecha) | *30 pedidos* |
| Mis pedidos | Estado vacío | Título *Todavía no tienes pedidos* · *Cuando compres, aquí vas a ver el estado de cada pedido y cuándo llega. Si compraste como invitado, el detalle está en el correo que te enviamos.* · botón *Explorar la tienda* |
| Detalle | Seguimiento: paso *Preparado* en curso | *Lo estamos preparando* |
| Detalle | Seguimiento: fecha del paso *Entregado* antes de entregar | *Estimado: martes 27 de octubre* (el diseño dice *Mañana, viernes 23 de octubre*; sin el *mañana* relativo, D-025) |
| Detalle | Seguimiento del retiro en tienda: pasos 3 y 4 | *Listo para retirar* · *Retirado* |
| Detalle | Pago pendiente: botón hacia la pantalla de pago | *Pagar $21.970* · con transferencia, *Ver datos para transferir* |

**Decisiones del agente (D-026):**

- El menú de la cuenta muestra solo *Mis pedidos* y *Cerrar sesión* hasta que Direcciones, Favoritos y Datos personales existan (7.5), para no enlazar a páginas que dan 404.
- *Seguir el envío* no aparece hasta que decidas los transportistas (decisión 2; ✅ aparece desde la 7.3). El seguimiento ya muestra *Despacha Starken · Código de seguimiento …* si el pedido tiene transportista y código.
- *Necesito ayuda con este pedido* abre un correo a la tienda con *Pedido N.º …* en el asunto (las páginas de Ayuda aún no existen). *Descargar boleta* queda oculto (D-012).
- *Volver a comprar* lleva a la Ficha del producto, como en el diseño: ahí se elige la variante y se ven el precio y el stock de hoy.
- Un invitado que entra a `/cuenta/pedidos` va a Ingresar: sus pedidos los ve en la Confirmación y en el correo hasta la 7.2.

## 7.2 · Invitado → cuenta

**Estado:** T3 ✅ aprobados (26-10-2026)

La 7.2 quedó lista el 26-10-2026 (D-027). Como Supabase exige confirmar el correo, el invitado no queda con la cuenta lista al pulsar *Crear cuenta*, y el aviso del diseño (*Listo, creamos tu cuenta · Ingresaste como …*) no sería cierto. Estos textos los propuso el agente; cada uno es una línea en `src/lib/auth/guest-account.ts`.

| Caso | Texto propuesto |
|---|---|
| Después de *Crear cuenta*, y al volver a la Confirmación mientras no confirme (reemplaza *Listo, creamos tu cuenta*) | **Revisa tu correo para terminar** · *Te enviamos un correo a … para confirmar tu cuenta. Cuando abras el enlace, vas a ver este pedido en Mis pedidos. Si no lo ves, revisa la carpeta de spam.* · botón *Reenviar el correo* → *Te enviamos el correo de nuevo.* |
| El correo del pedido ya tiene una cuenta (no se suman los pedidos, para no exponer datos si alguien escribió un correo ajeno) | **Ya hay una cuenta con …** · *Ingresa con ella para tus próximas compras. Este pedido no se suma a esa cuenta, pero tienes el detalle en tu correo.* · enlace *Ingresar* |
| Supabase no pudo enviar el correo | *No pudimos enviarte el correo para confirmar tu cuenta. Vuelve a intentarlo en unos minutos.* |
| Sesión vencida, pedido ajeno o sin pagar | *No pudimos crear tu cuenta desde este pedido. Recarga la página y vuelve a intentarlo.* |

**Decisiones del agente (D-027):**

- *Ver estado del pedido* solo aparece con una cuenta (en la Confirmación y en Transferencia pendiente). Al invitado no se le muestra: lo mandaría a Ingresar.
- El nombre de la cuenta es el destinatario del pedido (*Hola, Rocío*), porque el invitado no escribe otro.
- *Recibir novedades* se guarda igual que en Crear cuenta (en los datos del usuario), sin columna nueva ni envíos, hasta tu decisión 7b.

## 7.3 · Correos de los pedidos

**Estado:** T6 ✅ aprobados (26-10-2026)

Los correos siguen los artboards `CorreoConfirmacion`, `CorreoDespacho` y `CorreoAnulacion` (D-028). Estos textos no están en el canvas o cambian algo de él: los propuso el agente. Cada uno es una línea en `src/lib/email/templates.ts`.

| Correo | Caso | Texto propuesto |
|---|---|---|
| Confirmación | Pagado con cupón | Fila *Descuento −$1.249* antes del despacho (el artboard no la tiene y el total no cuadraría) |
| Confirmación | Retiro en tienda | *…Ahora lo preparamos y te avisamos cuando esté listo para retirar.* · bloque con *Disponible desde el …* y el horario y la dirección del local · fila *Retiro: Gratis* |
| Confirmación | Medio de pago | *con tarjeta de débito vía Webpay Plus* (el texto que ya usa la app; el artboard dice *en Webpay Plus*) |
| Despacho | Invitado (no tiene Mis pedidos) | *Puedes ver el detalle en la página del pedido.* (el enlace va a la Confirmación) |
| Despacho | Despacho propio | *Hola, Camila. Tu pedido N.º 1040 salió con nuestro despacho. Llega el …* · código sin *Seguir el envío* |
| Despacho | Retiro en tienda (la Confirmación promete *Recibirás un correo cuando puedas retirarlo*) | Asunto *Tu pedido N.º … está listo para retirar* · *Hola, Camila. Tu pedido N.º … ya está en la tienda Local Tajamar. Retira con tu RUT y número de pedido.* · dirección y horario |
| Despacho | Frase del artboard *Si no vas a estar, Starken deja un aviso y lo intenta de nuevo al día hábil siguiente* | **Se quitó**: depende de la política de cada transportista y no se verificó. Si el dueño la quiere, que dé el texto por transportista |
| Anulación | Vencido con tarjeta o Flow (hoy no se envía, decisión 6a) | *El pago no se completó antes del …, así que liberamos los productos y anulamos el pedido.* · vista previa *Venció el plazo para pagar* |
| Anulación | Por la tienda sin nota | *Tuvimos que anular tu pedido. Lo sentimos.* (con nota, la nota es el motivo, como en Mis pedidos) |
| Anulación | Pagado, reembolso todavía no hecho | *Te vamos a devolver $X* · *Lo devolvemos por el mismo medio con el que pagaste.* |
| Anulación | Reembolso en Flow / por transferencia | *El reembolso ya está hecho en Flow. Según tu banco, puede tardar unos días hábiles en verse en tu cuenta.* / *Te lo devolvimos por transferencia bancaria.* (decisión 5 ✅ 27-10-2026: mientras el reembolso esté pendiente, el correo de una transferencia pagada además le pide al cliente sus datos bancarios; la 7.4 agrega ese texto) |
| Anulación | Sin cobro y sin transferencia (por ejemplo, el cliente anula antes de pagar) | *No hicimos ningún cargo* · *No tienes nada más que hacer.* |
| Anulación | Transferencia vencida y el pie | *Si ya transferiste, escríbenos a hola@almacen.cl con el comprobante…* y *Si tienes dudas, escríbenos a hola@almacen.cl.* en vez de *respóndenos* / *responde este correo* (T8) |

**Decisiones del agente (D-028):**

- *Ver el pedido* lleva a Mis pedidos si el cliente tiene cuenta y a la Confirmación si compró como invitado. El correo de transferencia y el de pago devuelto siguen llevando a la página del pedido, porque ahí están los datos para transferir.
- Cada correo enviado queda en el historial del pedido (lo verás en la administración, 7.4).
- Mailinator no muestra los correos con «pedido» en el asunto (todos los nuestros lo llevan): los revisé en maildrop.cc. A tus clientes les llegan normal; es un filtro de esa bandeja pública.

## 7.4 · Administración

**Estado:** T10 ⏳

La administración sigue los artboards `AdminHeader`, `AdminPedidos`, `AdminPedido`, `AdminAnularPedido`, `AdminAlertas` y `AdminPedidoMovil` (D-029). Estos textos no están en el canvas o cambian algo de él: los propuso el agente. Están en `src/lib/admin/` (lista, alertas, validaciones y avisos), en las páginas de `src/app/admin/` y uno en `src/lib/email/templates.ts`.

| Dónde | Caso | Texto propuesto |
|---|---|---|
| **Correo** *Anulamos tu pedido* | Transferencia pagada y todavía sin devolver (decisión 5) | *Te vamos a devolver $13.980* · *Te lo devolvemos por transferencia. Escríbenos a hola@almacen.cl con tu banco, el tipo de cuenta, el número de cuenta y tu RUT.* (*escríbenos*, no *respóndenos*: T8) |
| Anular pedido | Opciones del motivo (lo que lee el cliente) | *No hay stock de un producto* → «Nos quedamos sin stock de un producto del pedido.» · *No se puede despachar a esa dirección* → «No podemos despachar a la dirección del pedido.» · *Lo pidió el cliente* → «Anulamos el pedido como nos pediste.» · *Otro motivo* (lo escribe el admin, de tú, hasta 200 caracteres) · *Sin motivo* → el cliente lee «Tuvimos que anular tu pedido. Lo sentimos.» |
| Anular pedido | Ayuda bajo el motivo | *Lo verá el cliente en el correo de anulación y en Mis pedidos.* · con *Sin motivo*: *El cliente leerá «Tuvimos que anular tu pedido. Lo sentimos.»* · con *Otro motivo*: *Escríbelo para el cliente, de tú.* |
| Anular pedido | Aviso *Esto no se puede deshacer* según el dinero | Pasarela: *Devolveremos $X en Webpay Plus y los productos volverán al stock. El reembolso puede tardar unos días hábiles en verse en la tarjeta.* (artboard; con Flow, *en la cuenta*) · Transferencia: *Devuélvele $X por transferencia. Los productos volverán al stock. Cuando hagas la transferencia, marca Ya devolví el dinero en el pedido.* · Sin pago: *Los productos volverán al stock. No hay nada que devolver: el pedido no está pagado.* Botón: *Anular y reembolsar* solo con pasarela; si no, *Anular pedido* |
| Pedido | Transferencia con la reserva vencida (el cron la anula en los 10 min siguientes) | *La reserva venció el …: si la transferencia llegó antes, puedes confirmarla igual.* |
| Pedido | Tarjeta o Flow pendiente | **Esperando el pago** · *El cliente está pagando con Flow. Si no paga antes del …, el pedido se anula solo y los productos vuelven al stock.* (sin acción) |
| Pedido | Anulado con el pago sin devolver (1042, reembolso fallido) | **Devuelve el pago** · *El pedido está anulado, pero el pago de $16.480 en Flow no se devolvió.* · botón *Reembolsar $16.480 en Flow* |
| Pedido | Transferencia anulada sin devolver | **Devuélvele $13.980 por transferencia** · *Pídele al cliente su banco, el tipo de cuenta, el número de cuenta y su RUT: si le avisaste por correo, te los envía a hola@almacen.cl. Cuando hagas la transferencia, márcalo aquí.* · botón *Ya devolví el dinero* |
| Pedido | Retiro en tienda | **Avisa que está listo para retirar** · *Cuando esté empacado en el Local Tajamar, márcalo y le avisamos al cliente por correo que puede retirarlo.* · *Marcar como listo para retirar* → **Confirma el retiro** · *Marcar como retirado* |
| Pedido | Entregado / anulado | **Nada pendiente** + *Entregado el …* (o *Retirado*) · anulado: *Pedido anulado el …* con el motivo, *Los productos volvieron al inventario y el reembolso de $X en Webpay Plus se completó.* (o *No hubo cobro.*) y *Le avisamos al cliente por correo.* si se envió |
| Pedido | Cliente | *Con cuenta* / *Compró como invitado* · *Primer pedido* / *1 pedido anterior* / *N pedidos anteriores* (por el correo) |
| Pedido | Intentos de pago | *Pendiente*, *Pagado*, *No se completó* (el artboard dice *Rechazado*, pero también son vencidos o reemplazados), *Reembolsado* y *Por devolver* |
| Pedido | Historial | *Transferencia confirmada · N.º de operación …*, *Correo de pedido confirmado*, *Correo de despacho* (*de listo para retirar*), *Correo de anulación*, *Pago de $X devuelto en Flow*, *Devolución por transferencia de $X*, *Alerta resuelta: …*, *Anulado por la tienda · «nota»*; quién: *Cliente*, *Administración* o *Sistema* |
| Avisos | Después de cada acción | *Listo: confirmamos el pago y el pedido quedó por preparar. Le enviamos al cliente el correo de pedido confirmado.* · *Listo: el pedido quedó en preparación.* · *Listo: el pedido quedó en camino. Le enviamos al cliente el correo con el seguimiento.* · *Listo: le avisamos al cliente por correo que puede retirarlo.* · *Listo: el pedido quedó entregado.* (*retirado*) · *Listo: anulamos el pedido y devolvimos $X en Webpay Plus.* · *Anulamos el pedido, pero el reembolso en Flow falló y quedó una alerta de pago. Vuelve a intentarlo desde aquí.* · *Anulamos el pedido. Devuélvele $X por transferencia y después marca Ya devolví el dinero.* · *Listo: el pedido quedó reembolsado.* · *Alerta resuelta.* |
| Avisos | Errores | *Tu sesión de administración terminó. Vuelve a ingresar para seguir.* · *El pedido cambió mientras lo mirabas. Recarga la página para ver cómo quedó.* · *No pudimos guardar el cambio. Vuelve a intentarlo en unos minutos.* · *El reembolso en Flow falló y quedó una alerta de pago con la respuesta de Flow. Vuelve a intentarlo más tarde, o hazlo a mano en su panel y marca la alerta como resuelta.* · campos: *Escribe solo letras y números, sin símbolos.*, *Elige el transportista.*, *Escribe el código de seguimiento.*, *Escribe el motivo que va a leer el cliente.* |
| Pedidos | Lista | Filtro *Necesitan una acción* con los pagos por devolver (botón *Devolver el pago*) · aviso de alertas: *1 reembolso fallido y 2 pagos después de anular.* · sin resultados: *No hay pedidos en este filtro.* / *No hay pedidos con «…» en todos.* · notas: *Vence el …* / *Venció el …*, *Pagado el …*, *Anulado por la tienda · falta devolver $X*, *Venció · pago devuelto*, *Lo anuló el cliente*, *Devuelto el …* |
| Alertas | Reembolso fallido (cambia el artboard) | *El reembolso en Flow respondió con un error. El cliente todavía tiene el cargo.* · Qué hacer: *Vuelve a intentar el reembolso desde el pedido. Si falla otra vez, hazlo a mano en el panel de Flow y avísale al cliente por correo. Después marca la alerta como resuelta.* · *Respuesta de Flow: …* |
| Alertas | Monto distinto (`amount_mismatch`, sin artboard) | **El pago no coincide con el pedido** · *Flow confirmó un monto o una orden distintos a los del intento. No se marcó como pagado y se intentó devolver.* · Qué hacer: *Revisa el pago en el panel de Flow y confirma que se devolvió. Si el cliente escribe, que vuelva a pagar desde el pedido.* |
| Alertas | Sin alertas | *No hay alertas sin resolver. Todo está en orden.* / *Todavía no hay alertas resueltas.* |

**Decisiones del agente (D-029):**

- Un pedido anulado con el pago sin devolver (como el 1042) se reembolsa desde su página: *Reembolsar $X en Flow*. Así también se reintenta un reembolso que falló. La alerta no se cierra sola: la cierra el admin.
- Si Webpay no responde a tiempo al reembolso, la tienda consulta a Transbank antes de darlo por fallido: el 1029 se devolvió aunque la respuesta llegó tarde (trampa 83).
- Flow sandbox rechazó el reembolso del 1042 por falta de fondos en el comercio de prueba (trampa 84): queda anulado, con el pago sin devolver y la alerta abierta, como estaba.
- Con una transferencia anulada, el pedido queda *Anulado* hasta que marcas *Ya devolví el dinero*; recién ahí pasa a *Reembolsado*. No se envía otro correo al marcarlo (si el dueño lo quiere, es el correo de anulación con *Te lo devolvimos por transferencia bancaria.*, que ya existe).
- La lista de pedidos en el móvil no tiene diseño: la tabla se desplaza a lo ancho.

## 7.5 · Direcciones, Favoritos y Datos personales

**Estado:** T12 ⏳

Lo que no está en los artboards de Direcciones, Favoritos y Datos personales (D-030). Si no dices nada, quedan así.

**Direcciones**
- Estado vacío: *Todavía no tienes direcciones guardadas. Agrega una y la completamos por ti en el checkout.* (y el formulario debajo).
- Avisos: *Guardamos la dirección.* · *Guardamos los cambios de la dirección.* · *Listo: es tu dirección principal.* · *Eliminamos la dirección.* · *Puedes guardar hasta 10 direcciones. Elimina una para agregar otra.* · *No encontramos esa dirección. Recarga la página y vuelve a intentarlo.*
- Confirmar al eliminar, en la misma tarjeta: *¿Eliminar Casa? Tus pedidos no cambian.* + *Sí, eliminar* / *Cancelar*.
- Si se elimina la principal, la más reciente de las que quedan pasa a ser la principal.
- Tope de 10 direcciones por cliente.
- Una dirección sin nombre (las que se guardaron en el checkout) se titula con la comuna (*Providencia*).
- La primera dirección es la principal y la principal no se puede desmarcar: nota *Tu primera dirección es la principal.* / *Para cambiarla, elige otra como principal.*
- Error de comuna: *Elige la comuna.* (el del checkout dice *…para calcular la fecha de entrega*).

**Favoritos**
- Sin la frase del artboard *Te avisamos por aquí si alguno baja de precio o se agota*: ese aviso no existe. Si se quiere, es una tarea aparte (y necesita un proveedor de correo, como la 7c).
- Al quitar uno: *Quitamos <producto> de tus favoritos.* + *Deshacer*.
- Un invitado o alguien sin sesión que toca el corazón va a Ingresar con el aviso *Ingresa o crea tu cuenta para guardar tus favoritos. Lo que elegiste se guarda al ingresar.*, y el producto **se guarda solo al ingresar** (propuesta). Si en vez de ingresar crea una cuenta nueva, el producto se pierde (tiene que confirmar el correo antes).

**Datos personales**
- Nombre y apellido van en columnas nuevas (`first_name`, `last_name`); el saludo sigue diciendo *Hola, <nombre>*. Las cuentas que nunca guardaron Datos personales ven su nombre completo partido en la primera palabra (nombre) y el resto (apellido) hasta que lo corrijan.
- Solo el nombre es obligatorio; apellido, teléfono y RUT son opcionales.
- *Correos de la tienda* se guarda al marcar o desmarcar: *Listo: te vamos a escribir con novedades y ofertas.* / *Listo: ya no te vamos a escribir con novedades.*
- Después de cambiar la contraseña: *Cambiamos tu contraseña. Cerramos tu sesión en los demás dispositivos.* Las otras sesiones caen al renovar su token (hasta 1 hora). Si se activa *Secure password change* en Supabase y la sesión es antigua: *Por seguridad, vuelve a ingresar con tu contraseña actual y cámbiala de nuevo.*
- **Contraseña actual (D-037, 04-12-2026):** el artboard solo tiene *Contraseña nueva*; ahora va antes un campo *Contraseña actual*. Sin escribirla: *Escribe tu contraseña actual.* Si no coincide: *La contraseña actual no es correcta. Revísala y vuelve a intentarlo.* Lo exige Supabase con *Require current password* (se descartó *Secure password change* porque rompe la cuenta del invitado).
- La nota para eliminar la cuenta se muestra también en móvil. El correo de contacto sigue siendo `hola@almacen.cl` (de ejemplo, T8).

**Checkout**
- Sin dirección guardada, el checkout precarga también el nombre, el apellido y el teléfono de Datos personales (además del RUT).
- El checkout sigue precargando una sola dirección (la principal o la última); elegir entre varias no está en el diseño.

## 7.6 · Reseñas

**Estado:** T14 ⏳

Lo que no está en los artboards `EscribirResena` y `Ficha` (D-031). Si no dices nada, quedan así.

**Quién ve qué al tocar *Escribir una opinión***
- Sin sesión: va a Ingresar y vuelve a las opiniones de la Ficha.
- Invitado: *Para opinar, crea tu cuenta* · *Las opiniones se publican con tu nombre. Al crear tu cuenta conservas tus pedidos; cuando recibas el producto, vuelve a esta ficha para opinar.* Debajo, el formulario de la 7.2 con el título *Crea tu cuenta* y *Solo falta una contraseña. El pedido N.º 1043 queda en tu cuenta.* Si el invitado no tiene pedidos: *Volver al producto* y *Ingresar o crear cuenta*.
- Cuenta sin el producto entregado (o que no lo compró): *Puedes opinar cuando recibas este producto.* · *Las opiniones son de quienes ya compraron y recibieron el producto. Si tu pedido va en camino, vuelve cuando llegue.* + *Volver al producto*. El botón no se oculta: para ocultarlo habría que consultar la sesión en cada Ficha.
- Mientras pregunta: *Revisando tu compra*. Si falla: *No pudimos revisar tu compra. Vuelve a intentarlo.* + *Volver a intentarlo*.

**Editar la propia** (el artboard dice *Puedes editarla cuando quieras desde ahí*)
- Quien ya opinó abre el mismo modal: *Edita tu opinión*, con lo suyo precargado y *Guardar cambios* (*Publicando* mientras guarda). Aviso: *Guardamos los cambios de tu opinión* · *Ya aparece así en la ficha de <producto>.* No hay *Eliminar* (no está en el diseño).
- Una por persona y producto: si de todas formas llega una segunda, *Ya publicaste una opinión de este producto. Puedes editarla desde su ficha.*

**Firma**
- Nombre (como el saludo) y comuna del pedido entregado más reciente con el producto; sin comuna si fue retiro en tienda. La pista dice la firma real: *Mínimo 20 caracteres. Se publica con tu nombre y comuna: Rocío · Providencia.* o *Se publica con tu nombre: María.*
- La firma queda la del momento de publicar: si después el cliente cambia su nombre o recibe otro pedido, no cambia (tampoco al editar la opinión).
- Si la cuenta no tiene nombre, el modal pide *Tu nombre* (*Lo guardamos en tus datos personales para firmar tu opinión.*) y lo guarda.

**Errores**
- *Elige de 1 a 5 estrellas.* · *Escribe al menos 20 caracteres.* · *Tu opinión puede tener hasta 2000 caracteres.* · *Usa hasta 80 caracteres en el título.* · *Escribe tu nombre.* · *Publicaste varias opiniones seguidas. Espera unos minutos y vuelve a intentarlo.* (10 por hora) · *Tu sesión se cerró. Ingresa de nuevo para publicar tu opinión.* · *No pudimos publicar tu opinión. Vuelve a intentarlo.*
- Ninguna estrella viene marcada (el artboard muestra 4 como ejemplo).

**Ficha**
- Sin opiniones: *Todavía no hay opiniones de este producto. Las publican quienes ya lo recibieron.* y el botón, sin promedio.
- Con opiniones: promedio grande, estrellas, *Basado en 1 opinión* / *Basado en N opiniones*; cada tarjeta con *Compra verificada* y *Nombre · Comuna · 28 de octubre de 2026*.
- Se muestran las 10 más recientes, también en móvil (no hay *Ver las N opiniones* todavía).
- En móvil, el modal ocupa el ancho con 16 px de margen y se desplaza por dentro (no hay artboard móvil).

## 7.7 · Los más vendidos

**Estado:** T17 ⏳

Decisión del dueño del 28-10-2026: solo cuentan los pedidos pagados desde `BEST_SELLERS_SINCE` (opción b). Lo demás son criterios del agente (D-032) que el dueño puede cambiar:

- **Qué cuenta:** pedidos `paid`, `processing`, `shipped` y `delivered`. Un pedido anulado o reembolsado deja de contar.
- **Ventana:** además de la fecha de inicio, solo los últimos 90 días.
- **Solo productos con stock:** un más vendido agotado no aparece en el Inicio.
- **Con 0 a 3 vendidos:** se muestra *Destacados* entero; no se mezclan vendidos y destacados bajo el título *Los más vendidos*.
- **Empate:** primero el de la venta más reciente.
- **Actualización:** el ranking se pone al día solo, a más tardar en una hora. Un pago no lo cambia al instante.
- **Sin orden *Más vendidos* en el Listado** por ahora (no es barato; queda anotado).

## 7.8 · Proxy de /cuenta y limpieza de invitados

**Estado:** T18 ⏳

La 7.8 no agrega textos a la interfaz. Lo que decidió el agente (D-033) y el dueño puede cambiar:

- **`volver` lleva también la query:** quien entra sin sesión a `/cuenta/pedidos?pagina=2` (o a una URL de `/admin` con filtros), después de ingresar vuelve a esa misma URL. Antes, la administración volvía sin la query.
- **El invitado va a Ingresar**, igual que sin sesión (como en el Detalle). Ingresar no le muestra un aviso especial; si el dueño quiere uno (por ejemplo *Para ver tu cuenta, ingresa o crea una*), sería un texto nuevo.
- **30 días sin actividad, no desde que se creó:** un invitado que vuelve con su carro abierto renueva la sesión y no se borra. Se cuenta la creación, el último ingreso o el último refresco de su sesión.
- **Qué nunca se borra:** cuentas con correo (también el invitado que pidió crear su cuenta y no confirmó), admins y cualquiera con pedidos, cupones usados o registros en el historial.
- **Mismo cron:** vencer pedidos y limpiar invitados corren por separado en la misma ejecución; si uno falla, el otro sigue, y la respuesta es 500 para que se note en Vercel.

## Fase 8 · Páginas de Ayuda

**Estado:** T20 ⏳ (03-12-2026). Las 7 páginas muestran *Texto en revisión* hasta que el dueño las apruebe. Al aprobar una: quitar `draft` en su `page.tsx` y cambiar `updatedAt` por la fecha del día.

Solo *Despacho y plazos* tiene diseño (template Contenido); su texto es el del artboard. Lo demás lo escribió el agente con las reglas de [reglas de negocio](../05-dominio/reglas-de-negocio.md) y lo que hace el código. **No es asesoría legal.**

Lo que agregó o decidió el agente, para que el dueño lo confirme:

- **Despacho y plazos:** filas nuevas en la tabla para el *Express, solo Región Metropolitana* ($4.990, día hábil siguiente si pagas antes de las 14:00) y el *Retiro en Local Tajamar* (gratis, desde el día hábil siguiente), que el dueño agregó después del diseño. Nota: *el despacho gratis se calcula sobre el total de los productos con el descuento del cupón, y no aplica al express*. Sección *Retiro en tienda* con la dirección, el horario y *Te avisamos por correo cuando esté listo*. La entrega entre 9:00 y 20:00 va en *¿Qué pasa si no hay nadie en casa?*. Se mantuvo la pregunta del diseño *¿Mi pedido llega en una sola entrega?* (*si un producto sale de otra bodega… el segundo envío no tiene costo*): confirmar que es real.
- **Cambios y devoluciones** (propuestas): producto *sin uso, con su embalaje original y sus accesorios*; el cliente escribe al correo y recibe los pasos; **el despacho de vuelta lo paga la tienda si hay falla o error, y el cliente si es un cambio por gusto** (o lo trae gratis a Local Tajamar); garantía legal de 6 meses (reparación, cambio o devolución); anular un pedido que no ha salido escribiendo al correo.
- **Preguntas frecuentes:** compra como invitado, medios de pago, pago rechazado, transferencia no hecha a tiempo, cupones, despacho, retiro, seguimiento, cambios, contraseña olvidada y eliminar la cuenta. No hay pregunta sobre la boleta (sin proveedor, D-012).
- **Contacto:** solo el correo, el retiro y la razón social. **Sin teléfono ni WhatsApp** (el dueño no ha dado uno).
- **Nosotros:** borrador mínimo con la frase del footer; no inventa historia. Lo ideal es que el dueño escriba el suyo.
- **Términos y condiciones:** quiénes somos, cuenta, precios en pesos con IVA incluido, el precio al confirmar es el que vale, reserva del stock (30 minutos con tarjeta o Flow, 48 horas con transferencia), anulación por falta de stock con devolución, medios de pago (la tienda no ve los datos de la tarjeta), despacho, cambios y garantía, cupones (uno por pedido, no canjeables por dinero), opiniones (con pedido entregado, firmadas *Nombre · Comuna*, se pueden ocultar las ofensivas), Ley 19.496 y Sernac, cambios a los términos. **Falta el domicilio legal** de la empresa.
- **Política de privacidad:** responsable, datos que se guardan (pedido, cuenta, pago sin datos de tarjeta, IP para limitar intentos), para qué, con quién (Transbank, Flow, el transportista, Supabase, Vercel, Resend y, desde el 04-12-2026, Cloudflare Turnstile en los formularios de acceso; algunos fuera de Chile), cookies (solo sesión, carro en el navegador y comuna, más la verificación de Cloudflare en los formularios de acceso; sin publicidad ni seguimiento), plazos (pedidos según la ley tributaria; invitados sin pedidos se borran a los 30 días sin actividad, **que solo es cierto con T18 activado**), derechos (acceso, corrección, eliminación, oposición) por correo. Si se agrega analítica, newsletter u otro servicio que reciba datos, actualizarla. Un abogado debe revisarla con la Ley 21.719, que reforma la 19.628.
- **Aviso *Texto en revisión*** (`Notice warning`): *Este texto es provisional y puede cambiar antes de que abramos la tienda.*
- **Menú de Ayuda:** el del template más *Política de privacidad* y *Nosotros*, que enlaza el footer. *Ayuda* en las migas lleva a Preguntas frecuentes (no hay página índice).

## Fase 8 · Pantallas de error y captcha

**Estado:** ⏳ (04-12-2026). Sin artboard: los propuso el agente (D-034, D-035). Quedan así si no dices nada.

- **Pantalla de error (tienda y cuenta):** título *No pudimos cargar esta página*; aviso *Fue un problema nuestro, no de tu conexión. Intenta de nuevo en unos segundos.* y *Si sigue pasando, escríbenos a {correo} con el código de abajo.*; *Código {digest}*; botones *Intentar de nuevo* (en espera, *Intentando*) y *Volver al inicio*.
- **Pantalla de error (checkout y resultado del pago):** igual, con *Fue un problema nuestro. Si ya pagaste, no vuelvas a pagar: revisa el correo de confirmación o escríbenos.* y *Volver al carro*.
- **Pantalla de error (administración):** *No pudimos cargar esta vista*, *Intenta de nuevo. Si se repite, revisa los logs de Vercel con el código del error.* y *Volver a pedidos*.
- **Captcha rechazado** (Ingresar, Crear cuenta, *¿Olvidaste tu contraseña?*, invitado): *No pudimos comprobar que no eres un robot. Espera unos segundos y vuelve a intentarlo.* Casi nadie verá el captcha: Turnstile solo muestra una casilla si Cloudflare duda.

## Fase 8 · Filtros Tipo y Color

**Estado:** ⏳ (04-12-2026). El diseño solo nombra los filtros (D-039). Los tipos y la forma de mostrar el color los decidió el dueño; lo demás lo propuso el agente y queda así si no dices nada.

- **Títulos de los grupos:** *Tipo* y *Color*, en el orden del diseño: Tipo, Color, Precio y Disponibilidad.
- **Varios a la vez:** se pueden marcar varios tipos o colores, y muestra los productos con cualquiera de ellos. *Limpiar filtros* también los quita.
- **Cuándo aparecen:** Tipo, solo en las categorías. Cada grupo muestra solo las opciones con productos en esa sección, y no aparece si no tiene ninguna (Cocina no tiene Color).
- **Color:** un chip por color con su muestra redonda y el nombre exacto de la variante (*Arena*, *Verde pino*). Sin conteo de productos por opción.

## Fase 8 · Metadata y accesibilidad

**Estado:** T23 ⏳ (04-12-2026). Sin artboard: los propusieron los agentes (D-042). Quedan así si no dices nada. Los títulos llevan el sufijo *· Audazia* del template (en la administración, *· Administración · Audazia*).

**Descripciones para buscadores y redes** (no se ven en la página):

| Ruta | Título | Descripción |
|---|---|---|
| `/` | *Audazia · Objetos para la casa* | *Cerámica de Pomaire, mantas de Chiloé, velas de soya y utensilios de madera nativa, hechos por talleres de Chile. Despacho gratis sobre $39.990.* (la frase del hero) |
| Por defecto (layout) | — | *Cerámica, textiles, velas y cocina hechos por talleres de Chile. Despacho gratis sobre $39.990 a todo Chile.* |
| `/novedades` | *Novedades* | *Lo último que llegó a Audazia de nuestros talleres: cerámica, textiles, velas y cocina para la casa.* |
| `/ofertas` | *Ofertas* | *Cerámica, textiles, velas y cocina con precio rebajado en Audazia, mientras haya stock.* |
| `/categorias/[slug]` | {nombre} | {descripción de la categoría}. *Despacho gratis sobre $39.990 a todo Chile.* Sin descripción: *{Nombre} de talleres de Chile en Audazia.* |
| `/productos/[slug]` | {nombre} | {descripción}. *{$X / Desde $X / Oferta $X, antes $Y}. Despacho gratis sobre $39.990.* |
| `/buscar` | *Buscar* | *Busca cerámica, textiles, velas y cocina en Audazia.* |
| `/ayuda/despacho` | *Despacho y plazos* | *Cuánto cuesta el despacho, cuándo llega tu pedido y cómo seguirlo. Gratis sobre $39.990 a todo Chile, o retíralo sin costo en Las Condes.* |
| `/ayuda/cambios-y-devoluciones` | *Cambios y devoluciones* | *Tienes 30 días desde que recibes tu pedido para cambiar o devolver un producto. Te contamos cómo hacerlo.* |
| `/ayuda/preguntas-frecuentes` | *Preguntas frecuentes* | *Respuestas sobre compras, pagos, despacho, cambios y tu cuenta en Audazia.* |
| `/ayuda/terminos` | *Términos y condiciones* | *Las condiciones para comprar en Audazia: precios, pagos, despacho, cambios y tus derechos como consumidor.* |
| `/carro` | *Tu carro* | *Revisa los productos de tu carro, el despacho y el total antes de pagar.* |
| `/checkout` | *Checkout* | *Completa tus datos de contacto, el despacho y el pago de tu pedido.* |
| `/pedido/[id]` | *Tu pedido* | *El estado de tu pedido y de tu pago.* |
| `/pedido/[id]/pago-rechazado` | *Pago no completado* | *Tu pago no se completó. Elige otra forma de pagar tu pedido.* |
| `/pedido/[id]/transferencia` | *Transferencia pendiente* | *Los datos para transferir y el plazo para pagar tu pedido.* |
| `/pedido/no-encontrado` | *No encontramos el pago* | *No encontramos un pedido de Audazia asociado a ese pago.* |
| `/cuenta/pedidos` | *Mis pedidos* | *Tus pedidos y en qué estado va cada uno.* |
| `/cuenta/pedidos/[n]` | *Detalle del pedido* | *Productos, despacho, pago y estado de tu pedido.* |
| `/cuenta/direcciones` | *Direcciones* | *Las direcciones de despacho guardadas en tu cuenta.* |
| `/cuenta/favoritos` | *Favoritos* | *Los productos que guardaste para después.* |
| `/cuenta/datos` | *Datos personales* | *Tus datos, tu contraseña y los correos que recibes de la tienda.* |
| `/ingresar` | *Ingresar o crear cuenta* | *Ingresa a tu cuenta o crea una para comprar más rápido y seguir tus pedidos.* |
| `/ingresar/recuperar` | *Recuperar contraseña* | *Te enviamos a tu correo un enlace para crear una contraseña nueva.* |
| `/ingresar/nueva-contrasena` | *Contraseña nueva* | *Crea una contraseña nueva para tu cuenta.* |
| `/admin/*` | {vista} · *Administración* | *Pedidos, pagos y alertas de la tienda.* |

Privacidad, Contacto y Nosotros mantienen la descripción que ya tenían. **Imagen para redes** (`/opengraph-image`): el logotipo *audazia.*, *Objetos para la casa* y *Cerámica, textiles, velas y cocina de talleres de Chile*, con los colores de la marca. Ojo: *talleres de Chile*, *Pomaire* y *Chiloé* vienen del hero del diseño; si el catálogo real no es así, hay que cambiarlos en los dos lugares.

**Accesibilidad** (textos que solo ven quienes navegan con teclado o lector de pantalla):

- *Ir al contenido*: enlace que aparece al apretar Tab por primera vez, en la tienda, el checkout y el 404.
- Nombres de zonas y botones: *Buscar en la tienda* (buscador del header), *Buscar productos* (buscador de Sin resultados y del 404), *Temas de ayuda* (menú lateral de Ayuda) y *Eliminar {producto}* (botón *Eliminar* del carro).
