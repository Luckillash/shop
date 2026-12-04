import { expect, type Page } from "@playwright/test";

// Piezas comunes de los specs: errores de consola de la app, desborde horizontal y el carro.

/** Producto de una sola variante y con stock holgado: lo usan el carro y los checkouts */
export const TEST_PRODUCT = {
  slug: "set-de-panos-de-cocina",
  name: "Set de paños de cocina",
  variantId: "428568c2-6226-4364-98ae-af2d204e087e",
};

/**
 * Junta los errores de consola y las excepciones de la página que vienen de la app (mismo origen).
 * Los recursos de terceros (imágenes de placehold.co, etc.) no cuentan. Devuelve la lista viva.
 */
export function watchAppErrors(page: Page, baseURL: string): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const url = msg.location().url ?? "";
    if (url && !url.startsWith(baseURL)) return;
    errors.push(`[console] ${msg.text()} (${url || "sin url"})`);
  });
  page.on("pageerror", (error) => errors.push(`[pageerror] ${error.message}`));
  return errors;
}

/** document.documentElement.scrollWidth <= innerWidth */
export async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `desborde horizontal: scrollWidth ${scrollWidth} > innerWidth ${innerWidth}`).toBeLessThanOrEqual(
    innerWidth,
  );
}

/**
 * La isla de compra de la Ficha terminó de cargar el stock (el botón deja de decir *Revisando
 * stock*). Se busca junto al selector de cantidad del producto, porque las tarjetas de
 * *Productos relacionados* también tienen botones *Agregar al carro*.
 */
export async function waitForProductPurchase(page: Page, productName: string) {
  const buyRow = page.getByRole("group", { name: `Cantidad de ${productName}`, exact: true }).locator("xpath=..");
  const add = buyRow.getByRole("button", { name: "Agregar al carro" });
  await expect(add).toBeEnabled();
  return add;
}

/** Abre la Ficha, agrega el producto y espera el drawer. Devuelve el `<dialog>` */
export async function addToCartFromProduct(page: Page, product = TEST_PRODUCT) {
  await page.goto(`/productos/${product.slug}`);
  const add = await waitForProductPurchase(page, product.name);
  await add.click();
  const drawer = page.getByRole("dialog", { name: "Tu carro" });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText(/^Agregaste .+ al carro$/)).toBeVisible();
  return drawer;
}
