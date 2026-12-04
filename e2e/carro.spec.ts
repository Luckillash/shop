import { expect, test } from "@playwright/test";
import { addToCartFromProduct, expectNoHorizontalOverflow, TEST_PRODUCT, watchAppErrors } from "./helpers/app";
import { missingOrderSecrets } from "./helpers/env";

// Carro sin sesión: drawer (<dialog> modal) desde la Ficha, cantidad, página Carro, cupón
// inexistente y Carro vacío. No crea pedidos ni escribe en la BD (el carro vive en localStorage).

let errors: string[] = [];

test.beforeEach(({ page, baseURL }) => {
  errors = watchAppErrors(page, baseURL!);
});

test.afterEach(() => {
  expect(errors, "errores de consola de la app").toEqual([]);
});

test("Carro vacío", async ({ page }) => {
  await page.goto("/carro");
  await expect(page.getByRole("heading", { level: 1, name: "Tu carro está vacío" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explorar la tienda" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("Agregar desde la Ficha, drawer, cantidad, Carro y eliminar", async ({ page }) => {
  const quantityName = new RegExp(`^Cantidad de ${TEST_PRODUCT.name}`);

  // Drawer: <dialog> abierto con showModal()
  const drawer = await addToCartFromProduct(page);
  expect(await drawer.evaluate((el) => el.matches("dialog:modal")), "el drawer es un <dialog> modal").toBe(true);
  await expect(drawer.getByRole("link", { name: "Ir a pagar" })).toBeVisible();
  await expect(drawer.getByRole("link", { name: "Ver carro" })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // Cambiar la cantidad en el drawer: el subtotal se duplica
  const subtotal = drawer.getByText(/^Subtotal/).locator("..");
  const before = Number(((await subtotal.textContent()) ?? "").replace(/\D/g, ""));
  const stepper = drawer.getByRole("group", { name: quantityName });
  await expect(stepper.getByRole("textbox")).toHaveValue("1");
  await stepper.getByRole("button", { name: "Agregar uno" }).click();
  await expect(stepper.getByRole("textbox")).toHaveValue("2");
  await expect.poll(async () => Number(((await subtotal.textContent()) ?? "").replace(/\D/g, ""))).toBe(before * 2);

  // Esc cierra el drawer
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();

  // Página Carro
  await page.goto("/carro");
  await expect(page.getByRole("heading", { level: 1, name: /^Tu carro/ })).toBeVisible();
  const line = page.getByRole("list", { name: "Productos en tu carro" });
  await expect(line.getByRole("link", { name: TEST_PRODUCT.name }).first()).toBeVisible();
  await expect(line.getByRole("group", { name: quantityName }).getByRole("textbox")).toHaveValue("2");
  await expect(page.getByRole("link", { name: "Seguir comprando" })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // Bajar la cantidad desde la página
  await line.getByRole("group", { name: quantityName }).getByRole("button", { name: "Quitar uno" }).click();
  await expect(line.getByRole("group", { name: quantityName }).getByRole("textbox")).toHaveValue("1");

  // Eliminar el último producto → Carro vacío con Deshacer
  await line.getByRole("button", { name: "Eliminar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Tu carro está vacío" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Deshacer" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("Cupón inexistente", async ({ page }, testInfo) => {
  // Rate limiting M14: 10 códigos inexistentes cada 10 min por IP. Una sola vez por corrida
  test.skip(testInfo.project.name !== "escritorio", "El cupón inexistente se prueba una sola vez (escritorio)");
  const missing = missingOrderSecrets().filter((k) => k === "SUPABASE_SECRET_KEY");
  test.skip(missing.length > 0, "Falta SUPABASE_SECRET_KEY: applyCoupon usa el cliente admin");

  await addToCartFromProduct(page);
  await page.goto("/carro");
  await expect(page.getByRole("heading", { level: 1, name: /^Tu carro/ })).toBeVisible();
  await page.getByRole("textbox", { name: "Cupón de descuento" }).fill("NOEXISTE-E2E");
  await page.getByRole("button", { name: "Aplicar cupón" }).click();
  await expect(page.getByText("Este cupón no es válido o ya venció. Revisa cómo lo escribiste.")).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
