import { expect, test } from "@playwright/test";
import { addToCartFromProduct, expectNoHorizontalOverflow, watchAppErrors } from "./helpers/app";

// Rutas protegidas sin sesión: el proxy redirige con 307 a Ingresar (trampa 75, D-033).

test("/cuenta sin sesión termina en Ingresar con volver", async ({ page, request, baseURL }) => {
  const errors = watchAppErrors(page, baseURL!);

  const response = await request.get("/cuenta", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers()["location"]).toMatch(/\/ingresar\?volver=%2Fcuenta$|\/ingresar\?volver=\/cuenta$/);

  await page.goto("/cuenta/pedidos");
  await expect(page).toHaveURL(/\/ingresar\?volver=(%2F|\/)cuenta(%2F|\/)pedidos$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ingresar" }).first()).toBeVisible();
  await expectNoHorizontalOverflow(page);
  expect(errors, "errores de consola de la app").toEqual([]);
});

test("/admin sin sesión termina en Ingresar", async ({ page, request, baseURL }) => {
  const errors = watchAppErrors(page, baseURL!);

  const response = await request.get("/admin", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers()["location"]).toMatch(/\/ingresar(\?|$)/);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/ingresar(\?|$)/);
  await expect(page.getByRole("button", { name: "Ingresar" }).first()).toBeVisible();
  expect(errors, "errores de consola de la app").toEqual([]);
});

// La pantalla *Continuar como invitado* de verdad (los specs de checkout crean la sesión con la llave
// secreta, helpers/guest-session.ts). Con el captcha activo en Supabase, Turnstile no le da token a
// Playwright y la acción responde el aviso del captcha (trampa 109): entonces se comprueba ese aviso
// y el test se marca como omitido. Solo en escritorio: cada vez crea un usuario anónimo y gasta el
// límite de sesiones de invitado (GUEST_RATE_LIMIT, 10 por hora y por IP).
test("Continuar como invitado abre el checkout", async ({ page, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "escritorio", "una vez por corrida");
  const errors = watchAppErrors(page, baseURL!);

  await addToCartFromProduct(page);
  await page.goto("/checkout");
  await expect(page.getByRole("heading", { name: "Comprar como invitado" })).toBeVisible();
  await page.getByRole("button", { name: "Continuar como invitado" }).click();

  const contact = page.getByRole("heading", { name: "Contacto", level: 2 });
  const captcha = page.getByText(/No pudimos comprobar que no eres un robot/);
  await expect(contact.or(captcha)).toBeVisible({ timeout: 30_000 });
  if (await captcha.isVisible()) {
    test.skip(true, "captcha activo en Supabase: Turnstile no da token a un navegador automatizado");
  }
  await expect(page.getByRole("textbox", { name: "Correo" })).toBeEditable();
  expect(errors, "errores de consola de la app").toEqual([]);
});
