# Pruebas de punta a punta (Playwright)

Corren contra el **build de producción** en `http://localhost:3310`, en dos proyectos: `escritorio` (1280×800) y `movil` (390×844, táctil). Solo usan Chromium.

## Cómo correrlas

```bash
npx playwright install chromium   # la primera vez
npm run build                     # NEXT_PUBLIC_SITE_URL=http://localhost:3310 queda fija en el build (trampa 73)
npm run test:e2e                  # levanta `next start -p 3310` si no hay un servidor en ese puerto
```

- Un spec o un proyecto: `npx playwright test carro --project=movil`.
- Informe: `npx playwright show-report`. Trazas y capturas solo de los tests que fallan, en `test-results/` (pueden mostrar los datos bancarios de la pantalla de transferencia: no las compartas).
- Otro puerto: `E2E_PORT=3320`, y `NEXT_PUBLIC_SITE_URL=http://localhost:3320` tanto al compilar como al correr Playwright (los retornos de pago la leen al arrancar `next start`, trampa 73).
- Si hay un `next start` viejo en el puerto, Playwright lo reusa aunque hayas vuelto a compilar (trampa 113).
- Si `next start` lo levantó Playwright, lo cierra al terminar. Si lo levantaste tú, ciérralo por el puerto (trampa 81).
- Si cambias `.env.local`, reinicia `next start`: lee las variables al arrancar.

## Specs

| Spec | Qué prueba | Toca la BD |
|---|---|---|
| `catalogo.spec.ts` | Inicio, Listado (filtro, orden, *Cargar más*), Ficha, Búsqueda con y sin resultados, 404. En cada vista: sin desborde horizontal y sin errores de consola | No |
| `carro.spec.ts` | Drawer (`<dialog>` modal) desde la Ficha, cantidad, Carro, eliminar, Carro vacío, cupón inexistente (**una vez por corrida**, solo `escritorio`: el rate limiting permite 10 cupones inexistentes cada 10 min por IP) | Solo el contador del rate limiting |
| `acceso.spec.ts` | `/cuenta` y `/admin` sin sesión → 307 a Ingresar | No |
| `checkout-transferencia.spec.ts` | Invitado → checkout → transferencia → *Transferencia pendiente* (número de pedido y datos bancarios iguales a `BANK_*`) | **Crea 1 pedido por proyecto** |
| `checkout-flow.spec.ts` | Invitado → Flow sandbox → simulador: *Quiero pagar la orden* → Confirmación (y `urlConfirmation` simulada, idempotente); *Quiero rechazar el pago* → Pago no completado | **Crea 2 pedidos por proyecto** |
| `checkout-webpay.spec.ts` | Invitado → formulario de Webpay de integración → *Anular compra y volver* → *Tu pago no se completó*. No escribe tarjetas | **Crea 1 pedido por proyecto** |

Los specs de checkout se omiten solos si en `.env.local` falta `SUPABASE_SECRET_KEY`, `FLOW_API_KEY` o `FLOW_SECRET_KEY` (o dicen `PEGAR_AQUI`).

## Base de datos compartida con producción

La base de Supabase es **la misma de `audazia.dev`**. Una corrida completa (los dos proyectos):

- Crea **8 pedidos** de prueba, con correos `prueba-e2e-…@maildrop.cc` (transferencia y Webpay) o `@mailinator.com` (Flow, que rechaza maildrop). Datos neutros: *Prueba E2E*, RUT `11.111.111-1`, Providencia.
- **Los anula al terminar cada test, pase o falle** (fixture `orderEmails` de `helpers/checkout.ts`), igual que el cron: los intentos `pending` pasan a `failed` y `cancel_order(id, 'tienda', 'Pedido de prueba E2E')` con la llave secreta, que devuelve el stock (trampa 74). No borra filas. Solo toca pedidos cuyo correo empieza con `prueba-e2e-`.
- El pedido pagado en Flow sandbox también queda `cancelled`, con su intento `paid` (dinero de prueba, no se reembolsa: trampa 84).
- Crea **3 usuarios anónimos**: la sesión de invitado de los specs de checkout, una por proyecto, se crea una vez por corrida con la llave secreta y se reutiliza (`helpers/guest-session.ts`, `e2e/.auth/`, se borra al empezar), y el test *Continuar como invitado* de `acceso.spec.ts` (solo escritorio) crea otra con la pantalla. Los dos primeros tienen pedidos, así que el cron de invitados no los borra.
- **Captcha:** con el captcha activo en Supabase, Turnstile no le da token a Playwright (trampa 109). Por eso la sesión de los specs de checkout no pasa por la pantalla: GoTrue no pide captcha con la llave secreta. El test de la pantalla de invitado comprueba el aviso del captcha y se marca como omitido. Un test nuevo que envíe Ingresar, Crear cuenta u *¿Olvidaste tu contraseña?* tiene que hacer lo mismo.
- Envía correos reales (Resend) a esas bandejas públicas.
- Límites que gasta (por IP o por usuario, en `rate_limits`): 1 de 10 sesiones de invitado por hora (la de la pantalla), 4 de 10 pedidos por hora por usuario y 1 de 10 cupones inexistentes cada 10 min. No corras la suite más de 4 veces en una hora.
- La limpieza escribe en la BD sin pasar por la app: la caché de stock de `next start` se actualiza al revalidar (hasta 1 h en la Ficha). La de producción no se toca.

Después de correrla, comprueba por SQL que no quedó nada pendiente:

```sql
select order_number, status from orders where contact_email like 'prueba-e2e-%' order by order_number;
```
