import { missingOrderSecrets } from "./helpers/env";
import { clp, expect, fillCheckout, test } from "./helpers/checkout";
import { orderIdByPaymentToken, ordersByEmail, paymentStatuses, testEmail } from "./helpers/orders";

// Checkout como invitado hasta el formulario de Webpay Plus de integración, y *Anular compra y
// volver*: Transbank vuelve por POST con TBK_TOKEN (trampa 69), sin commit → *Tu pago no se
// completó*. Regla del dueño: aquí no se escribe ningún número de tarjeta.

test.skip(missingOrderSecrets().length > 0, `Faltan secretos en .env.local: ${missingOrderSecrets().join(", ")}`);
test.setTimeout(180_000);

test("Webpay: Anular compra y volver → Pago no completado", async ({ page, orderEmails }, testInfo) => {
  const email = testEmail(`webpay-anular-${testInfo.project.name}`, "maildrop.cc");
  orderEmails.push(email);

  const { pay, total } = await fillCheckout(page, { email, payment: "webpay" });
  // El formulario oculto envía token_ws por POST a Transbank: de ahí sale el token del intento
  const toWebpay = page.waitForRequest((r) => r.method() === "POST" && /transbank\.cl/.test(r.url()), {
    timeout: 60_000,
  });
  await pay.click();
  await expect(
    page.getByRole("status").filter({ hasText: `Te estamos llevando a Webpay Plus para pagar ${clp(total)}` }),
  ).toBeVisible();
  const token = new URLSearchParams((await toWebpay).postData() ?? "").get("token_ws");
  expect(token, "el formulario envía token_ws").toBeTruthy();
  const orderId = await orderIdByPaymentToken("webpay", token!);
  expect(orderId, "el intento de Webpay está registrado con su token").toBeTruthy();
  const [order] = await ordersByEmail(email);
  testInfo.annotations.push({ type: "pedido creado", description: `N.º ${order.order_number}` });

  // Formulario de Webpay de integración: solo se anula
  await page.waitForURL(/transbank\.cl/, { timeout: 60_000, waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Anular compra y volver" }).click({ timeout: 60_000 });

  // Retorno por POST → 303: la primera navegación puede abortarse (ERR_ABORTED), así que se espera la URL final
  await expect(page).toHaveURL(new RegExp(`/pedido/${orderId}/pago-rechazado$`), { timeout: 90_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Tu pago no se completó" })).toBeVisible();
  await expect(page.getByText("Cancelaste el pago en Webpay Plus. No hicimos ningún cargo.")).toBeVisible();
  await expect(page.getByText("Tu pedido sigue guardado")).toBeVisible();
  await expect(page.getByRole("radio", { name: /^Tarjeta de crédito o débito/ })).toBeChecked();

  expect((await ordersByEmail(email))[0].status).toBe("pending");
  expect(await paymentStatuses(orderId!)).toEqual([{ provider: "webpay", status: "failed", attempt: 1 }]);
});
