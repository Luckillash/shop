import { expect, test, type Page } from "@playwright/test";
import { expectNoHorizontalOverflow, waitForProductPurchase, watchAppErrors } from "./helpers/app";

// Catálogo sin sesión: Inicio, Listado (filtro, orden, paginación), Ficha, Búsqueda y 404.
// En cada vista: sin desborde horizontal y sin errores de consola de la app.

let errors: string[] = [];

test.beforeEach(({ page, baseURL }) => {
  errors = watchAppErrors(page, baseURL!);
});

test.afterEach(() => {
  expect(errors, "errores de consola de la app").toEqual([]);
});

/** Precio actual de cada tarjeta del listado, en orden */
async function cardPrices(page: Page): Promise<number[]> {
  const texts = await page.getByRole("main").getByRole("article").allInnerTexts();
  return texts.map((t) => Number((t.match(/\$[\d.]+/)?.[0] ?? "").replace(/\D/g, "")));
}

test("Inicio", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Objetos para la casa, hechos con calma" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Explora por categoría" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("article").first()).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("Listado de una categoría: filtro, orden y limpiar", async ({ page }) => {
  await page.goto("/categorias/ceramica");
  await expect(page.getByRole("heading", { level: 1, name: "Cerámica" })).toBeVisible();
  const count = page.getByRole("main").getByRole("status").filter({ hasText: /productos?$/ });
  await expect(count).toHaveText(/^\d+ productos?$/);
  await expect(page.getByRole("main").getByRole("article").first()).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // Filtro Disponibilidad: el estado vive en la URL
  const inStock = page.getByRole("button", { name: "Con stock" });
  await expect(inStock).toHaveAttribute("aria-pressed", "false");
  await inStock.click();
  await expect(page).toHaveURL(/[?&]disponible=1/);
  await expect(page.getByRole("button", { name: "Con stock" })).toHaveAttribute("aria-pressed", "true");

  // Orden por menor precio
  await page.getByRole("combobox", { name: "Ordenar por" }).selectOption("menor-precio");
  await expect(page).toHaveURL(/[?&]orden=menor-precio/);
  await expect(page.getByRole("main").locator("[aria-busy]")).toHaveCount(0);
  const prices = await cardPrices(page);
  expect(prices.length).toBeGreaterThan(0);
  expect(prices, "ordenados de menor a mayor precio").toEqual([...prices].sort((a, b) => a - b));
  await expectNoHorizontalOverflow(page);

  // Limpiar filtros mantiene el orden y quita el filtro
  await page.getByRole("button", { name: "Limpiar filtros" }).click();
  await expect(page).not.toHaveURL(/disponible=1/);
  await expect(page).toHaveURL(/orden=menor-precio/);
});

test("Listado con paginación: Cargar más productos", async ({ page }) => {
  await page.goto("/novedades");
  await expect(page.getByRole("heading", { level: 1, name: "Novedades" })).toBeVisible();
  const progress = page.getByRole("progressbar", { name: /^Mostrando \d+ de \d+ productos$/ });
  await expect(progress).toBeVisible();
  const [shown, total] = ((await progress.getAttribute("aria-label")) ?? "").match(/\d+/g)!.map(Number);
  test.skip(shown >= total, `El catálogo tiene ${total} productos: cabe en una página`);

  await page.getByRole("link", { name: "Cargar más productos" }).click();
  await expect(page).toHaveURL(/[?&]pagina=2/);
  await expect
    .poll(() => page.getByRole("main").getByRole("article").count(), { message: "aparecen más productos" })
    .toBeGreaterThan(shown);
  await expect(page.getByRole("progressbar", { name: /^Mostrando \d+ de \d+ productos$/ })).not.toHaveAttribute(
    "aria-label",
    `Mostrando ${shown} de ${total} productos`,
  );
  await expectNoHorizontalOverflow(page);
});

test("Ficha de producto", async ({ page }) => {
  const response = await page.goto("/productos/taza-de-gres-esmaltado");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Taza de gres esmaltado" })).toBeVisible();
  await waitForProductPurchase(page, "Taza de gres esmaltado");
  await expect(page.getByRole("group", { name: "Cantidad de Taza de gres esmaltado" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Descripción" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("Búsqueda con resultados desde el formulario", async ({ page }) => {
  await page.goto("/buscar");
  await expect(page.getByRole("heading", { level: 1, name: "¿Qué estás buscando?" })).toBeVisible();
  const main = page.getByRole("main");
  await main.getByRole("searchbox", { name: "Buscar productos" }).fill("taza");
  await main.getByRole("button", { name: "Buscar" }).click();
  await expect(page).toHaveURL(/\/buscar\?q=taza/);
  await expect(page.getByRole("heading", { level: 1, name: 'Resultados para "taza"' })).toBeVisible();
  await expect(main.getByRole("status")).toHaveText(/^\d+ productos?$/);
  await expect(main.getByRole("link", { name: "Taza de gres esmaltado" }).first()).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("Búsqueda sin resultados", async ({ page }) => {
  await page.goto("/buscar?q=zzqxw");
  await expect(page.getByRole("heading", { level: 1, name: 'No encontramos resultados para "zzqxw"' })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Búsquedas populares" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Te podría interesar" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("URL inexistente responde 404", async ({ page }) => {
  // El 404 de Next registra el recurso fallido en la consola: es la respuesta esperada, no un error
  const response = await page.goto("/esta-pagina-no-existe-e2e");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "No encontramos esta página" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Volver al inicio" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  errors = errors.filter((e) => !/status of 404/.test(e));
});
