import fs from "node:fs";
import path from "node:path";
import { test as base, expect, type Page } from "@playwright/test";
import { addToCartFromProduct, TEST_PRODUCT } from "./app";
import { cancelOrdersByEmail } from "./orders";

// Checkout como invitado. La sesión anónima se crea una vez por proyecto y por corrida (la pantalla
// *Continuar como invitado*, en un fixture de worker) y se reutiliza en los specs que crean pedidos:
// así cada corrida crea 2 usuarios anónimos (escritorio y móvil) y no gasta el límite de sesiones de
// invitado (GUEST_RATE_LIMIT: 10 por hora y por IP). global-setup.ts borra los archivos al empezar.

export const AUTH_DIR = path.join(__dirname, "..", ".auth");

/** Datos de prueba neutros: RUT válido de prueba, celular chileno, comuna de la RM */
export const SHIPPING_DATA = {
  firstName: "Prueba",
  lastName: "E2E",
  rut: "11.111.111-1",
  phone: "+56 9 1234 5678",
  region: "Metropolitana de Santiago",
  commune: "Providencia",
  street: "Av. Providencia 1234",
};

export type PaymentChoice = "transfer" | "flow" | "webpay";

const PAYMENT_LABELS: Record<PaymentChoice, RegExp> = {
  webpay: /^Tarjeta de crédito o débito/,
  flow: /^Otros medios con Flow/,
  transfer: /^Transferencia bancaria/,
};

type GuestFixtures = {
  /** Correos de contacto usados en el test: al terminar se anulan sus pedidos */
  orderEmails: string[];
};

type GuestWorkerFixtures = { guestStatePath: string };

// El segundo parámetro de cada fixture se llama `provide` y no `use`: la regla de lint
// react-hooks/rules-of-hooks confunde `use(...)` con el hook de React
export const test = base.extend<GuestFixtures, GuestWorkerFixtures>({
  guestStatePath: [
    async ({ browser }, provide, workerInfo) => {
      const file = path.join(AUTH_DIR, `invitado-${workerInfo.project.name}.json`);
      if (!fs.existsSync(file)) {
        fs.mkdirSync(AUTH_DIR, { recursive: true });
        const context = await browser.newContext({ baseURL: workerInfo.project.use.baseURL });
        const page = await context.newPage();
        // Sin sesión y con algo en el carro, el checkout muestra Ingresar / Continuar como invitado
        await addToCartFromProduct(page);
        await page.goto("/checkout");
        await expect(page.getByRole("heading", { name: "Comprar como invitado" })).toBeVisible();
        await page.getByRole("button", { name: "Continuar como invitado" }).click();
        await expect(page.getByRole("heading", { name: "Contacto", level: 2 })).toBeVisible({ timeout: 30_000 });
        await expect(page.getByRole("textbox", { name: "Correo" })).toBeVisible();
        // Solo las cookies de la sesión: el carro (localStorage) lo arma cada test
        const state = await context.storageState();
        fs.writeFileSync(file, JSON.stringify({ cookies: state.cookies, origins: [] }, null, 2));
        await context.close();
      }
      await provide(file);
    },
    { scope: "worker" },
  ],
  storageState: async ({ guestStatePath }, provide) => {
    await provide(guestStatePath);
  },
  orderEmails: async ({}, provide, testInfo) => {
    const emails: string[] = [];
    await provide(emails);
    // Limpieza obligatoria (trampa 74): anula lo que haya creado el test, pase o falle
    for (const email of emails) {
      const cancelled = await cancelOrdersByEmail(email);
      for (const c of cancelled) {
        testInfo.annotations.push({
          type: "pedido",
          description: `N.º ${c.orderNumber}: ${c.before} → ${c.after}`,
        });
        console.log(`[e2e] pedido ${c.orderNumber}: ${c.before} → ${c.after}`);
      }
    }
  },
});

export { expect };

/**
 * Carro con el producto de prueba → *Ir a pagar* → Contacto → Despacho → Pago, hasta dejar elegido
 * el medio y aceptados los términos. Devuelve el botón *Pagar $TOTAL* y el total en pesos.
 */
export async function fillCheckout(page: Page, { email, payment }: { email: string; payment: PaymentChoice }) {
  const drawer = await addToCartFromProduct(page, TEST_PRODUCT);
  await drawer.getByRole("link", { name: "Ir a pagar" }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole("heading", { name: "Finaliza tu compra", level: 1 })).toBeVisible();

  // Paso 1 · Contacto
  const emailField = page.getByRole("textbox", { name: "Correo" });
  await expect(emailField).toBeEditable();
  await emailField.fill(email);
  await page.getByRole("button", { name: "Continuar al despacho" }).click();

  // Paso 2 · Despacho
  const firstName = page.getByRole("textbox", { name: "Nombre", exact: true });
  await expect(firstName).toBeEditable();
  await firstName.fill(SHIPPING_DATA.firstName);
  await page.getByRole("textbox", { name: "Apellido" }).fill(SHIPPING_DATA.lastName);
  await page.getByRole("textbox", { name: "RUT" }).fill(SHIPPING_DATA.rut);
  await page.getByRole("textbox", { name: "Teléfono" }).fill(SHIPPING_DATA.phone);
  await page.getByRole("radio", { name: /^Despacho a domicilio/ }).check();
  await page.getByRole("combobox", { name: "Región" }).selectOption(SHIPPING_DATA.region);
  await page.getByRole("combobox", { name: "Comuna" }).selectOption(SHIPPING_DATA.commune);
  await page.getByRole("textbox", { name: "Calle y número" }).fill(SHIPPING_DATA.street);
  await page.getByRole("button", { name: "Continuar al pago" }).click();

  // Paso 3 · Pago
  const method = page.getByRole("radio", { name: PAYMENT_LABELS[payment] });
  await expect(method).toBeEnabled({ timeout: 20_000 });
  await method.check();
  await page.getByRole("checkbox", { name: /Acepto los términos y condiciones/ }).check();
  const pay = page.getByRole("button", { name: /^Pagar \$[\d.]+$/ });
  await expect(pay).toBeEnabled();
  const label = (await pay.textContent()) ?? "";
  const total = Number(label.replace(/\D/g, ""));
  expect(total, "el botón Pagar muestra un total").toBeGreaterThan(0);
  return { pay, total };
}

/** "$12.990" como lo muestra la tienda */
export function clp(amount: number): string {
  return `$${amount.toLocaleString("es-CL")}`;
}
