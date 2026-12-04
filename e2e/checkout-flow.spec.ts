import type { Page } from "@playwright/test";
import { missingOrderSecrets } from "./helpers/env";
import { clp, expect, fillCheckout, test } from "./helpers/checkout";
import { orderIdByPaymentToken, ordersByEmail, paymentStatuses, testEmail } from "./helpers/orders";

// Checkout como invitado con Flow sandbox. En el checkout de Flow, el simulador (trampa 71) decide:
// *Quiero pagar la orden* (status 2) → Confirmación; *Quiero rechazar el pago* (status 3) → Pago no
// completado. El retorno (urlReturn) consulta getStatus por su cuenta, así que no hace falta que
// llegue urlConfirmation (no llega a localhost, trampas 32 y 72); igual se simula una vez para
// comprobar que es idempotente. Flow rechaza @maildrop.cc y @example.com: se paga con @mailinator.com.
// Si el sandbox no responde, es un fallo del entorno, no de la tienda.

test.skip(missingOrderSecrets().length > 0, `Faltan secretos en .env.local: ${missingOrderSecrets().join(", ")}`);
test.setTimeout(240_000);

const FLOW_HOST = /^https:\/\/sandbox\.flow\.cl\//;

/** Llega al checkout de Flow: devuelve el token del intento y el id del pedido */
async function goToFlow(page: Page, email: string) {
  const { pay, total } = await fillCheckout(page, { email, payment: "flow" });
  await pay.click();
  await expect(page.getByRole("status").filter({ hasText: `Te estamos llevando a Flow para pagar ${clp(total)}` })).toBeVisible();
  await page.waitForURL(FLOW_HOST, { timeout: 60_000, waitUntil: "domcontentloaded" });
  const token = new URL(page.url()).searchParams.get("token");
  expect(token, "la URL de Flow trae el token").toBeTruthy();
  const orderId = await orderIdByPaymentToken("flow", token!);
  expect(orderId, "el intento de Flow está registrado con su token").toBeTruthy();
  return { token: token!, orderId: orderId!, total };
}

/**
 * Checkout de Flow sandbox: *Selecciona el medio de pago* → *Pago con aplicación MACH o BCI* →
 * *Pagar ahora* → *Simulador de Pagos* con un select (*Quiero pagar la orden* / *Quiero rechazar
 * el pago de la orden*) y *Confirmar*. Sin escribir tarjetas.
 */
async function flowSimulator(page: Page, choice: "pagar" | "rechazar") {
  const simulator = page.getByRole("heading", { name: "Simulador de Pagos" });
  const mach = page.getByRole("heading", { name: "Pago con aplicación MACH o BCI" });
  await expect(page.getByText("Selecciona el medio de pago:")).toBeVisible({ timeout: 60_000 });
  await mach.click();
  await page.getByRole("button", { name: "Pagar ahora" }).click();
  await expect(simulator).toBeVisible({ timeout: 60_000 });
  await page
    .getByRole("combobox")
    .selectOption({ label: choice === "pagar" ? "Quiero pagar la orden" : "Quiero rechazar el pago de la orden" });
  await page.getByRole("button", { name: "Confirmar" }).click();
}

test("Flow: Quiero pagar la orden → Confirmación", async ({ page, request, orderEmails }, testInfo) => {
  const email = testEmail(`flow-pagar-${testInfo.project.name}`, "mailinator.com");
  orderEmails.push(email);
  const { token, orderId, total } = await goToFlow(page, email);
  const [order] = await ordersByEmail(email);
  testInfo.annotations.push({ type: "pedido creado", description: `N.º ${order.order_number}` });

  await flowSimulator(page, "pagar");

  // Flow vuelve por POST a urlReturn → 303 → /pedido/<id>
  await expect(page).toHaveURL(new RegExp(`/pedido/${orderId}$`), { timeout: 90_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Gracias, tu pedido está confirmado" })).toBeVisible({
    timeout: 45_000,
  });
  // El correo aparece en el texto de la Confirmación y en el formulario invitado → cuenta
  await expect(page.getByText(`Te enviamos el detalle a ${email}.`)).toBeVisible();
  await expect(page.getByText(new RegExp(`${order.order_number}`)).first()).toBeVisible();

  expect((await ordersByEmail(email))[0].status).toBe("paid");
  expect(await paymentStatuses(orderId)).toEqual([{ provider: "flow", status: "paid", attempt: 1 }]);
  expect(order.total).toBe(total);

  // urlConfirmation simulada (trampa 72): 200 y sin efecto sobre un pago ya registrado
  const confirm = await request.post("/api/pagos/flow/confirmacion", { form: { token } });
  expect(confirm.status()).toBe(200);
  expect(await paymentStatuses(orderId)).toEqual([{ provider: "flow", status: "paid", attempt: 1 }]);

  // El pago aprobado vacía el carro del navegador
  await page.goto("/carro");
  await expect(page.getByRole("heading", { level: 1, name: "Tu carro está vacío" })).toBeVisible();
});

test("Flow: Quiero rechazar el pago → Pago no completado", async ({ page, orderEmails }, testInfo) => {
  const email = testEmail(`flow-rechazar-${testInfo.project.name}`, "mailinator.com");
  orderEmails.push(email);
  const { orderId, total } = await goToFlow(page, email);
  const [order] = await ordersByEmail(email);
  testInfo.annotations.push({ type: "pedido creado", description: `N.º ${order.order_number}` });

  await flowSimulator(page, "rechazar");

  // Retorno por POST → 303: la primera navegación puede abortarse (ERR_ABORTED), así que se espera la URL final
  await expect(page).toHaveURL(new RegExp(`/pedido/${orderId}/pago-rechazado$`), { timeout: 90_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Tu pago en Flow no se completó" })).toBeVisible();
  await expect(
    page.getByText("El pago se canceló o se acabó el tiempo para completarlo en Flow. No hicimos ningún cargo."),
  ).toBeVisible();
  await expect(page.getByText("Tu pedido sigue guardado")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Elige cómo pagar" })).toBeVisible();
  // Flow queda preseleccionado y el botón ofrece reintentar con el mismo monto
  await expect(page.getByRole("radio", { name: /^Otros medios con Flow/ })).toBeChecked();
  await expect(page.getByRole("button", { name: `Reintentar pago ${clp(total)}` })).toBeVisible();

  expect((await ordersByEmail(email))[0].status).toBe("pending");
  expect(await paymentStatuses(orderId)).toEqual([{ provider: "flow", status: "failed", attempt: 1 }]);
});
