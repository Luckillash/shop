---
title: "Entorno local: instalación, ejecución y servidores MCP"
description: "Cómo levantar el proyecto (npm run dev), qué scripts existen, cómo hacer las pruebas de punta a punta (next start, Edge por CDP, curl -I), qué datos y cuentas de prueba usar y qué servidores MCP tiene disponibles un agente."
keywords: ["instalación", "npm run dev", "build", "lint", "mcp", "supabase", "vercel", "github", "flow", "transbank", ".mcp.json", "e2e", "punta a punta", "next start", "cdp", "edge", "curl", "cuentas de prueba", "mailinator", "maildrop"]
related: ["01-fundamentos/forma-de-trabajo.md", "07-referencia/variables-de-entorno.md", "07-referencia/recursos-externos.md", "07-referencia/trampas-conocidas.md", "02-arquitectura/vision-de-arquitectura.md"]
source: ["avance-del-proyecto.md (original, en git) §5", "package.json", ".mcp.json", ".claude/settings.local.json"]
estado: "vigente"
---

# Entorno local

> **Úsalo cuando:** necesitas ejecutar, compilar, probar de punta a punta o verificar el proyecto, elegir datos o cuentas de prueba, o saber qué herramientas MCP tienes. La forma de trabajar (qué preguntar, qué actualizar) está en [forma-de-trabajo.md](forma-de-trabajo.md).

## Requisitos

- Node.js 24 y npm 11 (las versiones con que se creó el proyecto).
- Para la base de datos: el proyecto de Supabase `nswchmyzgcutyehhuche`. Es **el mismo que usa producción** (`audazia.dev`): lo que hagas en local se ve en el sitio público ([forma-de-trabajo.md](forma-de-trabajo.md#base-de-supabase-compartida-con-producción)).
- No hay Python en la máquina. Para scripts usa Node (`.mjs`) o Bash.

## Pasos

```bash
# 1. Variables de entorno (ver 07-referencia/variables-de-entorno.md)
#    .env.local necesita las variables de Supabase, pagos, Resend y CRON_SECRET

# 2. Dependencias y servidor de desarrollo
npm install
npm run dev          # http://localhost:3000
```

## Scripts

| Comando | Qué hace | Cuándo usarlo |
|---|---|---|
| `npm run dev` | `next dev` con Turbopack. También regenera el bloque de `AGENTS.md` y los tipos `PageProps`/`LayoutProps` | Desarrollo |
| `npm run build` | `next build`: compila y valida los tipos de TypeScript | **Antes de dar una tarea por terminada** |
| `npm run start` | Sirve el build de producción | Probar el build |
| `npm run lint` | `eslint` (flat config: `core-web-vitals` + `typescript`) | Antes de terminar |
| `npm test` | `vitest` en modo watch | Mientras desarrollas |
| `npm run test:run` | `vitest run`: una sola pasada, termina con código ≠ 0 si algo falla | Antes de terminar y en CI |

## Tests (Vitest)

- Configuración en `vitest.config.mts`: `@vitejs/plugin-react`, entorno `jsdom`, alias `@/` con `resolve.tsconfigPaths` (Vite 8 lo hace sin plugin) y `include: src/**/*.test.{ts,tsx}`.
- Los tests van **junto al archivo que prueban**: `src/lib/format/rut.ts` → `rut.test.ts`.
- Importa las funciones de forma explícita (`import { describe, expect, test } from "vitest"`). No hay globals.
- Componentes: `@testing-library/react` (`render`, `screen`). Ejemplo: `src/app/page.test.tsx`.
- **Vitest no soporta Server Components `async`.** Pruébalos con tests E2E (Playwright; hay una guía en `node_modules/next/dist/docs/app/guides/testing/`) o prueba por separado la lógica que usan.
- Fechas: fija el instante en UTC (`new Date("2026-10-25T01:00:00Z")`) y verifica la salida en `America/Santiago`. No dependas de la zona horaria de la máquina.
- Si Vitest no resuelve los paquetes, revisa la trampa 90.

## Tests E2E (Playwright)

Desde el 04-12-2026, en `e2e/` (detalle en `e2e/README.md`). Corren contra el build de producción en el puerto 3310, en dos proyectos: `escritorio` (1280×800) y `movil` (390×844, táctil).

```bash
npx playwright install chromium   # la primera vez
npm run build                     # con NEXT_PUBLIC_SITE_URL=http://localhost:3310 (trampa 73)
npm run test:e2e                  # o un spec: npx playwright test carro --project=movil
```

- **Crean pedidos en la base compartida con producción**: 8 por corrida completa (transferencia, Flow pagar y rechazar, y Webpay anulado, en los dos proyectos), con correos `prueba-e2e-…`. Los anulan al terminar cada test, pase o falle, con `cancel_order` y la llave secreta, y solo tocan pedidos con ese prefijo. También crean 3 usuarios anónimos. Anota en el [avance](../08-estado/avance.md) los pedidos de cada corrida.
- Gastan rate limiting por IP y por usuario: **no corras la suite completa más de 4 veces en una hora** (trampa 106).
- Sin `SUPABASE_SECRET_KEY` o las llaves de Flow en `.env.local`, los specs de checkout se omiten solos.
- Con el captcha activo, la sesión de invitado de los specs de checkout se crea con la llave secreta (Turnstile no le da token a Playwright, trampa 109) y el test de la pantalla de invitado se omite.
- Webpay solo se prueba hasta *Anular compra y volver*: las tarjetas de prueba las escribe el dueño.
- Las trazas y capturas de los tests que fallan (`test-results/`, `playwright-report/`, ignorados por git) pueden mostrar los datos bancarios y los del comercio en Flow: no las compartas (trampa 105).
- Las pruebas manuales por CDP de abajo siguen sirviendo para revisar una pantalla nueva antes de escribir su test.

## Pruebas de punta a punta

Cada subetapa que toca pantallas o rutas termina con una prueba de punta a punta en local, contra el build de producción.

### Build y servidor

1. `npm run build`. Revisa la salida:
   - Las rutas mantienen su marca: el Inicio **○**, los listados y la Ficha **◐**, y las páginas de la cuenta y la administración la que tenían. Si una cambia, explica por qué.
   - No aparece *blocking-route* (trampa 4) ni *resumable* (trampa 62).
   - Si falla con `EPERM` en `.next/static` o `.next/server`, bórralos y reintenta (trampa 85).
2. `npx next start -p <puerto>` (por ejemplo `3310`, que está en las *Redirect URLs* de Supabase). `NEXT_PUBLIC_SITE_URL` queda fija en el build y debe coincidir con ese puerto (trampa 73). Las variables que lee una página ○ tienen que ser las mismas en el build y en el servidor (trampa 93).
3. Si ya hay un `next dev` abierto, no abras otro; si no lo abriste tú, pregunta antes de cerrarlo (trampa 81).
4. Revisa el log de `next start` al final: tampoco debe aparecer *blocking-route* ni *resumable*.

### Navegador (Edge por CDP)

- Prueba a **1280 y a 390 px reales**. Edge headless no baja de 504 px (trampa 49): para 390 px carga la página en un `<iframe>` de 390 px servido desde `localhost` en otro puerto (trampa 52).
- **Una pestaña nueva por vista** (`/json/new` o `Target.createTarget`): en una pestaña reutilizada los `<Suspense>` pueden quedar sin revelar (trampa 63).
- Espera a que llegue el contenido del `<Suspense>` antes de escribir en un formulario (trampa 89). Enter y Espacio se envían con `text`, y no esperes `readyState === 'complete'` (trampa 92). Webpay de integración tiene sus propias reglas (trampa 66).
- En Git Bash, pasa las rutas que empiezan con `/` con `MSYS_NO_PATHCONV=1` (trampa 94).
- En cada vista comprueba: **sin desborde horizontal** (`document.documentElement.scrollWidth <= innerWidth`) y **sin errores de consola de la app**.

### Códigos HTTP (`curl -I`)

Contra `next start`, con cuatro identidades:

| Identidad | Cómo |
|---|---|
| Sin cookie | `curl -I http://localhost:<puerto>/<ruta>` |
| Sesión anónima (invitado) | Con las cookies de una sesión de invitado (`-b`) |
| Cuenta | Con las cookies de una cuenta de cliente |
| Admin | Con las cookies de una cuenta `admin` |

Lo esperado hoy: `/cuenta/*` sin cookie o con sesión anónima → 307 a `/ingresar?volver=…`, con cuenta → 200; el Detalle de un pedido ajeno → 404; `/admin/*` sin sesión → 307 a Ingresar, con una cuenta sin el rol → 404, con admin → 200. Detalle en [rutas-y-paginas.md](../02-arquitectura/rutas-y-paginas.md) y la trampa 75.

El cron en local: `curl -H "Authorization: Bearer <CRON_SECRET de .env.local>" http://localhost:<puerto>/api/cron/expirar-pedidos`. Sin el encabezado debe responder 401.

## Servidores MCP del proyecto

Están en `.mcp.json` y habilitados en `.claude/settings.local.json`.

| Servidor | Tipo | Qué ofrece | Notas |
|---|---|---|---|
| `supabase` | HTTP (`mcp.supabase.com`) | `docs`, `account`, `database`, `debugging`, `development`, `functions`, `branching` sobre el proyecto `nswchmyzgcutyehhuche` | Pide autenticación la primera vez. Con él puedes aplicar el SQL, listar tablas y revisar logs y advisors |
| `vercel` | HTTP (`mcp.vercel.com`) | Proyectos, despliegues y logs de build, variables de entorno, dominios y DNS, runtime logs y errores, cron, firewall, `search_vercel_documentation`… | Pide autenticación (OAuth) la primera vez. Proyecto **`shop`** (plan Hobby): despliega `audazia.dev` desde la rama `main` en cada push. No pidas ni imprimas secretos; no descifres variables salvo que te lo pidan. Las variables *sensitive* no se pueden volver a leer (trampa 98) |
| `github` | HTTP (`api.githubcopilot.com/mcp/`) | Repositorio `Luckillash/shop`: issues, pull requests, ramas, commits, archivos, Actions, búsqueda de código | Se autentica con un token personal leído de la variable de entorno `GITHUB_PERSONAL_ACCESS_TOKEN` (`.mcp.json` lo expande; **nunca** escribas el token en el archivo: está versionado). Sin la variable, el servidor no conecta. Verificado el 25-10-2026: `get_me` → `Luckillash`; el repositorio es **público**. Pide confirmación antes de crear PRs, comentar, hacer merge o cerrar issues |
| `flow` | stdio (`node …/flow-mcp/mcp/server.js`) | Una herramienta por endpoint: `flow_payment_create`, `flow_payment_getStatus`, `flow_refund_create`… | **Sandbox**. Firma y `apiKey` se añaden solos. Recursos `flow-docs://`. Ver la nota de rutas abajo |
| `transbank` | stdio (`node …/transbank-mcp/mcp/server.js`) | `tbk_webpay_plus_create`, `tbk_webpay_plus_commit`, `tbk_webpay_plus_status`, `tbk_webpay_plus_refund`… | Ambiente de **integración**. Recursos `tbk-docs://`. Ver la nota de rutas abajo |

> **Rutas de los MCP de pagos:** el workspace está en `C:\Users\lucas\Desktop\MCPS\` y los servidores en `flow-mcp/` y `transbank-mcp/`. Al 03-12-2026, `.mcp.json` todavía apunta a `C:/Users/lucas/OneDrive/Escritorio/MCPS/{flow,transbank}/mcp/server.js`, que ya no existe: si `flow` o `transbank` no conectan, corrige esas rutas (pídelo antes: el archivo está versionado).

> Los MCP de pagos sirven para **probar y explorar** las APIs. La tienda debe llamar a Flow y Transbank desde su propio código de servidor ([06-implementacion/](../06-implementacion/)), no a través del MCP.
>
> El MCP `vercel` sirve para **operar el despliegue**: revisar el cron (ventana corta alrededor de las 09:00 UTC, trampa 97), cargar las variables de producción (`create_project_env`; ver [variables-de-entorno.md](../07-referencia/variables-de-entorno.md)), revisar builds fallidos (`get_deployment`, `list_deployment_events`) y errores en producción (`get_runtime_errors`, luego `get_runtime_logs`). Escribe en la cuenta real del dueño: pide confirmación antes de crear, promover, revertir o cambiar DNS.

> El MCP `github` sirve para **colaborar en el repositorio**: leer y abrir issues, preparar ramas y pull requests, revisar commits y buscar código. Llama a `get_me` primero para confirmar la cuenta. Antes de abrir un PR, busca una plantilla (`pull_request_template.md` o `.github/PULL_REQUEST_TEMPLATE/`); hoy no hay. Todo lo que publiques es visible (el repositorio es público) y notifica a quien menciones con `@`. Los commits siguen haciéndose con `git` en local; el MCP no reemplaza al repositorio local.

## Datos y cuentas de prueba

La base es la de producción: antes de crear o cambiar datos, lee [forma-de-trabajo.md](forma-de-trabajo.md#base-de-supabase-compartida-con-producción). Anota en el [avance](../08-estado/avance.md) cada pedido, cuenta y usuario anónimo que crees.

### Cuentas

| Cuenta | Rol | Para qué sirve |
|---|---|---|
| `prueba.fase5@almacen.cl` | `customer` desde el 03-12-2026 (fue `admin` para probar la 7.4; T9 ✅) | Cliente de prueba con 30 pedidos. Para probar la administración, usa la cuenta del dueño |
| `almacen.registro72@mailinator.com` | Cliente | Pedidos **1044** (entregado a domicilio, con comuna), **1047** (retiro en tienda, sin comuna) y **1048** (anulado por el cliente). Tiene una dirección en Providencia |
| `almacen.invitado72@mailinator.com` | Cliente (ex invitado) | Pedidos **1038**, **1039** y **1043** |

- **No uses la cuenta real del dueño.**
- Para probar como invitado, entra o compra como invitado (sesión anónima).
- Las contraseñas no están en ningún archivo: si necesitas una, cámbiala con la API de administración y dásela al dueño en el chat ([forma-de-trabajo.md](forma-de-trabajo.md#contraseñas-de-las-cuentas-de-prueba)). Para crear una cuenta sin buzón real, trampa 60.
- Los números de pedido pueden saltarse (no existe el 1037, trampa 79). Revisa en el avance cuál es el próximo.

### Correos

- **Supabase Auth** (crear cuenta, cambio de correo, recuperar contraseña): `@mailinator.com`, bandeja pública (trampa 78).
- **Correos de pedidos:** `@maildrop.cc`, porque mailinator descarta los asuntos con «pedido» (trampa 80). Flow rechaza `@maildrop.cc`: paga con mailinator y cambia `contact_email` del pedido de prueba antes del envío.
- Nunca `@example.com` (Flow lo rechaza, trampa 34) ni correos de personas reales.

### Pagos

- Las tarjetas de prueba **las escribe el dueño**: no escribas números de tarjeta en los formularios.
- En Flow sandbox puedes pagar o rechazar desde el simulador, sin tarjeta (trampa 71).
- Después de probar, anula con `cancel_order` lo que quede pendiente, o retendrá stock (trampa 74).

| Pasarela | Tarjeta | Otros datos |
|---|---|---|
| Webpay Plus (integración) | VISA `4051885600446623`, CVV `123` (aprobada) · MASTERCARD `5186059559590568` (rechazada) | RUT `11.111.111-1`, clave `123`. Código de comercio `597055555532` |
| Flow (sandbox) | `4051885600446623`, CVV `123` | RUT `11111111-1`, clave `123`. Monto mínimo $350. **No uses `@example.com`** en `email`: Flow lo rechaza (código 1620) |
