import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, watchAppErrors } from "./helpers/app";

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
