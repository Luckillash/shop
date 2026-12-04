// URL pública del sitio, sin / final (07-referencia/variables-de-entorno.md).
//
// 1. NEXT_PUBLIC_SITE_URL si existe: local (http://localhost:3310) y producción (https://audazia.dev).
// 2. Si falta y es un despliegue de Vercel (preview), la URL de ese despliegue (VERCEL_URL, sin
//    protocolo): así los retornos de Webpay y Flow y los enlaces de los correos vuelven al preview
//    y no a producción. Solo existe en el servidor; los que llaman a esta función también.
// 3. Si no hay ninguna, undefined: quien la usa decide (fallar o usar la URL de la petición).

type Env = Partial<Record<"NEXT_PUBLIC_SITE_URL" | "VERCEL_URL", string>>;

// Lectura literal de process.env.NEXT_PUBLIC_SITE_URL: Next la reemplaza en el build (trampa 73)
const processEnv = (): Env => ({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  VERCEL_URL: process.env.VERCEL_URL,
});

export function publicSiteUrl(env: Env = processEnv()): string | undefined {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  return undefined;
}
