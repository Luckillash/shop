import { readEnv, missingOrderSecrets } from "./helpers/env";
import { clp, expect, fillCheckout, test } from "./helpers/checkout";
import { ordersByEmail, paymentStatuses, testEmail } from "./helpers/orders";

// Checkout como invitado con transferencia → *Transferencia pendiente*. Crea un pedido real en la
// BD compartida con producción; el fixture orderEmails lo anula al terminar (devuelve el stock).
// Los datos bancarios se comparan con BANK_* de .env.local sin imprimirlos.

test.skip(missingOrderSecrets().length > 0, `Faltan secretos en .env.local: ${missingOrderSecrets().join(", ")}`);
test.setTimeout(120_000);

const BANK_ROWS: [label: string, envKey: string][] = [
  ["Banco", "BANK_NAME"],
  ["Tipo de cuenta", "BANK_ACCOUNT_TYPE"],
  ["Número de cuenta", "BANK_ACCOUNT_NUMBER"],
  ["Titular", "BANK_ACCOUNT_HOLDER"],
  ["RUT", "BANK_ACCOUNT_RUT"],
  ["Correo", "BANK_ACCOUNT_EMAIL"],
];

test("Invitado paga con transferencia y ve los datos para transferir", async ({ page, orderEmails }, testInfo) => {
  // Correos de pedidos: maildrop.cc (mailinator descarta los asuntos con «pedido», trampa 80)
  const email = testEmail(`transfer-${testInfo.project.name}`, "maildrop.cc");
  orderEmails.push(email);

  const { pay, total } = await fillCheckout(page, { email, payment: "transfer" });
  await pay.click();
  await expect(page.getByRole("status").filter({ hasText: "Estamos creando tu pedido" })).toBeVisible();

  await page.waitForURL(/\/pedido\/[0-9a-f-]{36}\/transferencia$/, { timeout: 45_000 });
  const orderId = page.url().match(/\/pedido\/([0-9a-f-]{36})\//)![1];

  // El pedido existe en la BD, con ese correo, pendiente y con un intento de transferencia pendiente
  const [order] = await ordersByEmail(email);
  expect(order, "se creó el pedido").toBeTruthy();
  expect(order.id).toBe(orderId);
  expect(order.status).toBe("pending");
  expect(order.total).toBe(total);
  expect(await paymentStatuses(orderId)).toEqual([{ provider: "transfer", status: "pending", attempt: 1 }]);
  testInfo.annotations.push({ type: "pedido creado", description: `N.º ${order.order_number}` });

  // Pantalla Transferencia pendiente
  await expect(page.getByText("Pago pendiente", { exact: true })).toBeVisible();
  await expect(page.getByText(`Pedido N.º ${order.order_number}`, { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: `Transfiere ${clp(total)} para confirmar tu pedido` }),
  ).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();

  // Datos para transferir: cada fila con su botón Copiar, valores iguales a BANK_* (sin imprimirlos)
  const card = page.getByRole("region", { name: "Datos para transferir" });
  await expect(card).toBeVisible();
  await expect(card.getByRole("button", { name: "Copiar todos los datos" })).toBeVisible();
  const env = readEnv();
  const rows = await card.locator("dl > div").evaluateAll((divs) =>
    divs.map((d) => ({ label: d.querySelector("dt")?.textContent ?? "", value: d.querySelector("dd")?.textContent ?? "" })),
  );
  const shown = new Map(rows.map((r) => [r.label, r.value]));
  expect(shown.get("Monto")).toBe(clp(total));
  expect(shown.get("Mensaje")).toBe(`Pedido ${order.order_number}`);
  for (const [label, key] of BANK_ROWS) {
    expect(shown.has(label), `fila ${label}`).toBe(true);
    // Booleano: si falla, el reporte no muestra el dato bancario
    expect(shown.get(label) === env[key], `${label} coincide con ${key}`).toBe(true);
    await expect(card.getByRole("button", { name: `Copiar ${label.toLowerCase()}` })).toBeVisible();
  }

  // Copiar: el botón cambia a Copiado y se anuncia con role="status"
  await card.getByRole("button", { name: "Copiar mensaje" }).click();
  await expect(card.getByRole("button", { name: "Copiado: mensaje" })).toBeVisible();
  await expect(card.getByRole("status")).toHaveText("Copiaste mensaje.");

  await expect(page.getByText(`Escribe «Pedido ${order.order_number}» en el mensaje de la transferencia.`, { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pagar con tarjeta en su lugar" })).toBeVisible();

  // La transferencia vacía el carro del navegador
  await page.goto("/carro");
  await expect(page.getByRole("heading", { level: 1, name: "Tu carro está vacío" })).toBeVisible();
});
