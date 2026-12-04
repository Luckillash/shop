---
title: "Recursos externos: artifacts de diseño, documentación de pasarelas, MCP y Next.js"
description: "Enlaces y rutas a todo lo que está fuera de esta carpeta: los artifacts del diseño Almacén y cómo leer sus artboards, la documentación de Flow y Transbank del workspace, los servidores MCP y la documentación de Next.js incluida en node_modules."
keywords: ["recursos", "enlaces", "artifacts", "artboards", "canvas", "dc.html", "manual", "claude.ai", "flow", "transbank", "mcp", "supabase", "vercel", "github", "next docs", "node_modules"]
related: ["01-fundamentos/entorno-local.md", "04-diseno/principios-voz-y-accesibilidad.md", "07-referencia/trampas-conocidas.md", "02-arquitectura/decisiones.md"]
source: [".mcp.json", "diseno-almacen.md (original, en git) §1, §6"]
estado: "vigente"
---

# Recursos externos

> **Úsalo cuando:** necesitas una fuente que no está en esta carpeta.

## Diseño (artifacts de claude.ai)

| Artifact | URL | Notas |
|---|---|---|
| Design system **Almacén** | https://claude.ai/artifact/8ueRvwVuopKWk3enu498tj | `tokens.json`, `components/bundle.js`, `components/bundle.css` y el manual (`project/README.md`). El código se portó de la versión `1792726192-c055` (fase 2; ver la trampa 41) |
| **Almacén · Templates de la tienda** | https://claude.ai/artifact/E7sfHjPteptX18QCaikCri | 57 pantallas y el mapa de estados después de pagar. **Es la única fuente de diseño** (compra, pago, cuenta, administración y correos). Tiene instalada la versión `1792708668-3de7` del design system |
| **Almacén — Flujo de compra** | https://claude.ai/artifact/9otwRsPJLSkA4HHCvjDKCV | Versión anterior, archivada el 25-10-2026 (Inicio, Header y Footer). No usar |

### Cómo leer los artboards

- Se leen con la herramienta `Artifact`, **no con WebFetch**.
- Primero `action: "list"`, `scope: "files"` para ver los nombres de los archivos. Después `action: "read"` con `paths: ["project/<Artboard>.dc.html"]` (por ejemplo `project/AdminPedido.dc.html`, o varios a la vez).
- El mapa `FlujoPostcompra` resume, por cada `orders.status`, la pantalla del cliente, el correo y el botón de la administración.
- Los artboards usan el bundle React 18 del design system (`Almacen.Button`, etc.). **No lo cargues**: usa los componentes portados en `src/components/ui/` y crea los que falten con el mismo criterio (D-006). Los correos van con estilos en línea.
- Los datos de los artboards (nombres, el pedido 10482, montos) son **de ejemplo**: los reales salen de la base.
- El manual del design system es `project/README.md` del artifact del design system. Tiene, entre otras, las secciones *Pedidos: estados*, *Cuenta*, *Administración* y *Correos*.

## Pasarelas (documentación del workspace)

Las rutas son relativas a esta carpeta (`shop/documentación/`).

| Pasarela | Índice | Archivos clave |
|---|---|---|
| Transbank | `../../transbank-mcp/documentación/README.md` | `02-guias/webpay-plus.md`, `01-fundamentos/retornos-y-redirecciones.md`, `04-objetos/codigos-y-enumeraciones.md`, `05-pruebas/tarjetas-de-prueba.md`, `07-referencia/trampas-conocidas.md`, `07-referencia/checklist-produccion.md` |
| Flow | `../../flow-mcp/documentación/README.md` | `02-guias/pagos-ecommerce.md`, `01-fundamentos/firma-hmac.md`, `01-fundamentos/callbacks.md`, `03-api-reference/payment.md`, `03-api-reference/refund.md`, `07-referencia/trampas-conocidas.md` |

> En los frontmatter de otros archivos, las rutas `../flow/…` y `../transbank/…` son relativas a la **raíz del proyecto** (`shop/`). Desde esta carpeta, agrega un `../`. Las carpetas se llaman hoy `flow-mcp/` y `transbank-mcp/`: si una ruta dice `flow/` o `transbank/`, léela con el nombre nuevo. Ruta absoluta: `C:/Users/lucas/Desktop/MCPS/{flow-mcp,transbank-mcp}/documentación/` (antes estaban en `C:/Users/lucas/OneDrive/Escritorio/MCPS/{flow,transbank}/`).

También están disponibles como recursos MCP: `flow-docs://<ruta>` y `tbk-docs://<ruta>`.

## Servidores MCP (`.mcp.json`)

| Servidor | Para qué | Primeras lecturas |
|---|---|---|
| `supabase` | Consultar y migrar la BD, generar tipos, ver logs y advisors, buscar documentación | `search_docs` antes de usar una API de Supabase que no conozcas |
| `vercel` | Desplegar y operar la tienda: proyecto, variables de entorno, dominios/DNS, logs de build y de runtime, cron | `search_vercel_documentation` antes de usar una función de Vercel que no conozcas; `list_projects` para confirmar el proyecto (no adivines IDs) |
| `github` | Issues, pull requests, ramas y Actions del repositorio `Luckillash/shop` | Confirma el dueño y el repositorio (`Luckillash/shop`) antes de escribir; todo lo que publiques notifica a quien menciones |
| `flow` | Probar la API de Flow en sandbox | `flow-docs://README.md`, `flow-docs://07-referencia/trampas-conocidas.md` |
| `transbank` | Probar Webpay en integración | `tbk-docs://README.md`, `tbk-docs://07-referencia/trampas-conocidas.md` |

## Next.js 16.4

Documentación incluida en el proyecto: `node_modules/next/dist/docs/` (`01-app/` para App Router). **Es obligatoria** (ver `AGENTS.md`). El índice de las guías más útiles está en [01-fundamentos/stack-y-versiones.md](../01-fundamentos/stack-y-versiones.md#regla-obligatoria).

## Documentos originales

Esta estructura se armó a partir de dos documentos originales, `avance-del-proyecto.md` y `diseno-almacen.md`, que junto con los prompts y las listas de tareas de las fases 5 a 7 estaban en una carpeta de archivo. Esa carpeta se eliminó el 03-12-2026: su contenido vigente está en las secciones numeradas, y el historial de git la conserva. **La fuente vigente son las secciones numeradas.** Las líneas `source:` de los frontmatter pueden seguir nombrando esos archivos como origen.
