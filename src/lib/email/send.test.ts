import { afterEach, expect, test, vi } from "vitest";

// send.ts importa "server-only", que en Vitest lanzaría: se reemplaza por un módulo vacío
vi.mock("server-only", () => ({}));

const EMAIL = { to: "cliente@correo.cl", subject: "Asunto", html: "<p>Hola</p>", text: "Hola" };

async function sentBody(env: Record<string, string>) {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  vi.resetModules();
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "email_1" }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  const { sendEmail } = await import("./send");
  expect(await sendEmail(EMAIL)).toBe("email_1");
  const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  return JSON.parse(String(init.body)) as Record<string, unknown>;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

test("sin buzón real no manda reply_to (T8)", async () => {
  const body = await sentBody({ NEXT_PUBLIC_CONTACT_EMAIL: "" });
  expect(body).not.toHaveProperty("reply_to");
  expect(body.to).toEqual(["cliente@correo.cl"]);
});

test("con NEXT_PUBLIC_CONTACT_EMAIL, las respuestas van al buzón de la tienda", async () => {
  const body = await sentBody({ NEXT_PUBLIC_CONTACT_EMAIL: "hola@tienda.cl" });
  expect(body.reply_to).toBe("hola@tienda.cl");
});
