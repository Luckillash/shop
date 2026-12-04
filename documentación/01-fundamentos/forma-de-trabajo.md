---
title: "Forma de trabajo con el agente"
description: "Cómo se trabaja en el proyecto: una subetapa por chat, plantilla de prompt, qué preguntar al dueño, qué revisar antes de empezar, la base de Supabase compartida con producción, seguridad por acción, git y despliegue, y qué documentos actualizar al terminar."
keywords: ["forma de trabajo", "subetapa", "plan", "prompt", "plantilla", "dueño", "decisiones", "propuestas", "textos propuestos", "cron", "datos de prueba", "base compartida", "apply_migration", "seguridad", "rls", "git", "commit", "push", "despliegue", "leyendas"]
related: ["01-fundamentos/entorno-local.md", "01-fundamentos/convenciones-de-codigo.md", "06-implementacion/hoja-de-ruta.md", "08-estado/avance.md", "02-arquitectura/decisiones.md", "04-diseno/textos-propuestos.md", "07-referencia/trampas-conocidas.md"]
source: ["prompts de la fase 7 (2026-10-25 a 2026-10-28)", "AGENTS.md"]
estado: "vigente"
---

# Forma de trabajo

> **Úsalo cuando:** empiezas un chat nuevo, vas a escribir el prompt de una tarea o vas a cerrar una subetapa. Los procedimientos concretos (cómo levantar, probar y verificar) están en [entorno-local.md](entorno-local.md) y [convenciones-de-codigo.md](convenciones-de-codigo.md).

## Una subetapa por chat

- Antes de implementar una fase o una tarea grande, **propón un plan en subetapas** (orden, dependencias y decisiones que necesitas del dueño) y espera su aprobación.
- Con el plan aprobado, cada chat hace una sola subetapa: *"haz la X y detente al terminarla"*. No sigas con la siguiente aunque tengas contexto.
- Responde en español.

## Plantilla de prompt para una tarea nueva

Los prompts de cada subetapa siguen siempre estas secciones, en este orden:

1. **Lee primero:** `AGENTS.md`, [README.md](../README.md), [avance.md](../08-estado/avance.md), [trampas-conocidas.md](../07-referencia/trampas-conocidas.md) (con los números que importan) y los documentos de la tarea.
2. **Lo que ya existe (úsalo, no lo dupliques):** módulos, componentes, funciones SQL y patrones que la tarea debe reutilizar, con su ruta.
3. **Alcance:** qué hay que hacer, con sus artboards y las decisiones ya tomadas. Lo que queda fuera, dicho explícitamente.
4. **Contexto que no está en el código:** base compartida, pedidos y cuentas de prueba, variables que no existen en producción, estado del cron, etc.
5. **Pendiente antes de empezar:** lo que hay que revisar o aplicar antes de tocar código (ver [abajo](#antes-de-empezar)).
6. **Cómo quiero que trabajes:** seguridad, renderizado, pruebas y qué documentos actualizar.

Si algo cambió desde que se escribió el prompt (pedidos de prueba, respuestas del dueño, deploys), actualízalo antes de pegarlo.

## Qué preguntar al dueño

- Pregunta **solo lo que de verdad le toca decidir**: cuentas y paneles, textos nuevos, permisos sobre datos, deploys que cambian producción.
- En lo demás, usa el criterio de la documentación y anota la decisión en [02-arquitectura/decisiones.md](../02-arquitectura/decisiones.md).
- Lo que no esté en el artboard (un texto, un estado vacío, un mensaje) es una **propuesta**: impleméntala y anótala en [04-diseno/textos-propuestos.md](../04-diseno/textos-propuestos.md) para que el dueño la revise.
- Lo que le toque hacer al dueño va a la tabla *Tareas del dueño* de la [hoja de ruta](../06-implementacion/hoja-de-ruta.md).

## Antes de empezar

1. Revisa si el dueño respondió alguna tarea pendiente (tabla *Tareas del dueño* en [06-implementacion/hoja-de-ruta.md](../06-implementacion/hoja-de-ruta.md)). Si respondió, aplícala primero.
2. Revisa el cron con el MCP de Vercel: busca `[cron] expirar-pedidos` y `[cron] limpiar-anonimos` en una **ventana corta alrededor de las 09:00 UTC** (las consultas largas se cortan; trampa 97).
3. Comprueba que `https://audazia.dev` responda 200.
4. Si algo falló o no aparece, **avisa antes de seguir**.
5. Mira `git status`: si hay cambios sin commit de otra subetapa, no los mezcles con los tuyos (ver [Git](#git-y-despliegue)).

## Leyendas de la hoja de ruta

| Quién | Prioridad |
|---|---|
| 👤 el dueño (cuentas, paneles o decisiones) | 🔴 sin esto no se publica |
| 🤖 el agente | 🟠 importante |
| 👥 los dos | 🟢 mejora |

## Base de Supabase compartida con producción

**Hay un solo proyecto de Supabase (`nswchmyzgcutyehhuche`) para el desarrollo y para `audazia.dev`.** Toda migración o dato de prueba se ve en el sitio público. Así va a seguir (D-038): es el proyecto de producción, y después de abrir la tienda los tests E2E de checkout se corren solo con permiso del dueño.

- Migraciones con `apply_migration` y SQL **idempotente** (si falla la herramienta, trampa 46).
- **No borres ni cambies datos de prueba sin permiso.** Para probar un cambio de estado de un pedido de prueba, usa una transacción revertida (`begin … rollback`), o pide permiso y restáuralo idéntico.
- Si creas datos de prueba que se ven en el sitio (por ejemplo, reseñas): textos neutros, bórralos al terminar, invalida los tags que correspondan (`invalidate_by_tags` del MCP de Vercel, o `revalidateTag` desde la app) y verifica por SQL que no quedó nada.
- Anota en el [avance](../08-estado/avance.md) (sección de datos de prueba) cada pedido, cuenta y usuario anónimo que crees.
- Cuentas y correos de prueba: ver [entorno-local.md](entorno-local.md#datos-y-cuentas-de-prueba).

## Seguridad por acción

En cada Server Action o Route Handler nuevo:

- Montos y estados salen del **servidor**, nunca del formulario.
- Filtra por `user_id` además del RLS: el RLS de un admin deja ver todo.
- Usa la llave secreta (`createSupabaseAdmin()`) solo si es imprescindible.
- Comprueba por SQL, en una transacción revertida, lo que puede hacer cada rol: `anon`, `authenticated` y el invitado (sesión anónima).
- Después de cada migración: revisa los advisors (`get_advisors`) y regenera `src/types/database.ts`.

## Cambios que afectan producción

- **Pregunta antes de desplegar** algo que borre datos o cambie el comportamiento de producción. Propón dejarlo detrás de una variable de entorno, como `ANON_CLEANUP_ENABLED` (limpieza de anónimos) o `BEST_SELLERS_SINCE` (*Los más vendidos*). Ver [variables-de-entorno.md](../07-referencia/variables-de-entorno.md).
- **Pregunta antes de marcar o desmarcar un admin** (`profiles.role`).

## Git y despliegue

- Repositorio `Luckillash/shop`, rama `main`. **Cada push a `main` despliega en producción** (Vercel, proyecto `shop`, `audazia.dev`).
- Commit o push **solo cuando el dueño lo pida**.
- Un commit por subetapa. No mezcles tus cambios con cambios sin commit de otra subetapa: si los hay, pregunta.
- Detalle en [convenciones-de-codigo.md](convenciones-de-codigo.md#git-y-despliegue).

## Contraseñas de las cuentas de prueba

Si necesitas entrar con una cuenta de prueba, cambia su contraseña con la API de administración de Supabase y dásela al dueño **en el chat**. Nunca escribas contraseñas en archivos (ni en la documentación ni en el código).

## Al terminar una subetapa

Antes de dar la subetapa por terminada, cumple [Cuándo una tarea está terminada](convenciones-de-codigo.md#cuándo-una-tarea-está-terminada). Después actualiza lo que corresponda:

| Documento | Qué |
|---|---|
| [08-estado/avance.md](../08-estado/avance.md) | Lo hecho, cómo se verificó y los datos de prueba creados |
| [08-estado/registro-de-cambios.md](../08-estado/registro-de-cambios.md) | Una entrada con la fecha |
| [06-implementacion/hoja-de-ruta.md](../06-implementacion/hoja-de-ruta.md) | Estado de la subetapa, tareas del dueño y pendientes |
| [07-referencia/brechas-diseno-vs-datos.md](../07-referencia/brechas-diseno-vs-datos.md) | Brechas cerradas o nuevas |
| [02-arquitectura/decisiones.md](../02-arquitectura/decisiones.md) | Decisiones nuevas |
| [04-diseno/templates.md](../04-diseno/templates.md) | Si cambia el diseño de una pantalla |
| [04-diseno/textos-propuestos.md](../04-diseno/textos-propuestos.md) | Textos y estados que no están en el artboard |
| [02-arquitectura/rutas-y-paginas.md](../02-arquitectura/rutas-y-paginas.md) | Rutas nuevas o cambios de protección |
| [03-base-de-datos/](../03-base-de-datos/) | Si hay migración: el documento de la tabla, `sql/ecommerce_schema.sql` y su copia en `sql/AAAA-MM-DD_*.sql` |
| [07-referencia/trampas-conocidas.md](../07-referencia/trampas-conocidas.md) | Trampas nuevas, numeradas al final |
| [07-referencia/variables-de-entorno.md](../07-referencia/variables-de-entorno.md) | Variables nuevas |
| [07-referencia/checklist-produccion.md](../07-referencia/checklist-produccion.md) | Lo que falta o queda listo para producción |
