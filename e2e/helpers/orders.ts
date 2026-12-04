import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { envValue } from "./env";

// Limpieza de los pedidos que crean los specs de checkout. La base es la de producción: solo se
// anulan pedidos de prueba (nunca se borran filas) y solo los que tienen un correo de prueba E2E.
// Hace lo mismo que el cron (src/lib/payments/expire.ts): los intentos pending pasan a failed y
// cancel_order con service_role (auth.uid() null = staff), que devuelve el stock (trampa 74).

/** Prefijo de los correos de contacto de los pedidos de prueba: la limpieza solo toca esos */
export const TEST_EMAIL_PREFIX = "prueba-e2e-";
const TEST_DOMAINS = ["@maildrop.cc", "@mailinator.com"];

let client: SupabaseClient | null = null;

function admin(): SupabaseClient {
  client ??= createClient(envValue("NEXT_PUBLIC_SUPABASE_URL"), envValue("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export function isTestEmail(email: string | null | undefined): boolean {
  return !!email && email.startsWith(TEST_EMAIL_PREFIX) && TEST_DOMAINS.some((d) => email.endsWith(d));
}

/** Correo único por test: `prueba-e2e-<etiqueta>-<instante>@dominio` */
export function testEmail(tag: string, domain: "maildrop.cc" | "mailinator.com"): string {
  const safe = tag.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `${TEST_EMAIL_PREFIX}${safe}-${Date.now().toString(36)}@${domain}`;
}

export type TestOrder = { id: string; order_number: number; status: string; total: number };

/** Pedidos creados con ese correo de contacto */
export async function ordersByEmail(email: string): Promise<TestOrder[]> {
  if (!isTestEmail(email)) throw new Error("ordersByEmail solo acepta correos de prueba E2E");
  const { data, error } = await admin()
    .from("orders")
    .select("id, order_number, status, total")
    .eq("contact_email", email)
    .order("order_number");
  if (error) throw new Error(`No se pudieron leer los pedidos de prueba: ${error.message}`);
  return (data ?? []).map((o) => ({ ...o, total: Number(o.total) }));
}

/** Pedido al que pertenece un intento de pago (por el token de la pasarela) */
export async function orderIdByPaymentToken(provider: "flow" | "webpay", token: string): Promise<string | null> {
  const { data, error } = await admin()
    .from("payments")
    .select("order_id")
    .eq("provider", provider)
    .eq("provider_payment_id", token)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el intento de pago: ${error.message}`);
  return data?.order_id ?? null;
}

export async function paymentStatuses(orderId: string): Promise<{ provider: string; status: string; attempt: number }[]> {
  const { data, error } = await admin()
    .from("payments")
    .select("provider, status, attempt")
    .eq("order_id", orderId)
    .order("attempt");
  if (error) throw new Error(`No se pudieron leer los intentos: ${error.message}`);
  return data ?? [];
}

/** Stock actual de una variante */
export async function variantStock(variantId: string): Promise<number> {
  const { data, error } = await admin().from("product_variants").select("stock").eq("id", variantId).single();
  if (error) throw new Error(`No se pudo leer el stock: ${error.message}`);
  return data.stock as number;
}

/**
 * Anula todos los pedidos de un correo de prueba que no estén anulados. Devuelve lo que hizo, para
 * anotarlo en el reporte. Un pedido `paid` (Flow aprobado en el simulador) también se anula: el
 * dinero de prueba no se reembolsa (Flow sandbox no tiene saldo, trampa 84).
 */
export async function cancelOrdersByEmail(email: string): Promise<{ orderNumber: number; before: string; after: string }[]> {
  const db = admin();
  const result: { orderNumber: number; before: string; after: string }[] = [];
  for (const order of await ordersByEmail(email)) {
    if (order.status === "cancelled" || order.status === "refunded") {
      result.push({ orderNumber: order.order_number, before: order.status, after: order.status });
      continue;
    }
    const { error: failError } = await db
      .from("payments")
      .update({ status: "failed" })
      .eq("order_id", order.id)
      .eq("status", "pending");
    if (failError) throw new Error(`Pedido ${order.order_number}: no se pudo marcar el intento: ${failError.message}`);
    const { error } = await db.rpc("cancel_order", {
      p_order_id: order.id,
      p_reason: "tienda",
      p_note: "Pedido de prueba E2E",
    });
    if (error) throw new Error(`Pedido ${order.order_number}: cancel_order falló: ${error.message}`);
    const [after] = (await ordersByEmail(email)).filter((o) => o.id === order.id);
    result.push({ orderNumber: order.order_number, before: order.status, after: after?.status ?? "?" });
  }
  return result;
}
