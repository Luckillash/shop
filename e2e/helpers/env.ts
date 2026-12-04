import fs from "node:fs";
import path from "node:path";

// Lee .env.local de la raíz del proyecto sin imprimir nada. Los valores nunca se registran: los
// tests solo los comparan (y en los mensajes de error se nombra la variable, no su valor).

const ENV_FILE = path.join(__dirname, "..", "..", ".env.local");

/** Variables que necesitan los specs que crean pedidos (la app y la limpieza) */
const ORDER_SECRETS = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY", "FLOW_API_KEY", "FLOW_SECRET_KEY"] as const;

let cache: Record<string, string> | null = null;

export function readEnv(): Record<string, string> {
  if (cache) return cache;
  const env: Record<string, string> = {};
  if (!fs.existsSync(ENV_FILE)) return (cache = env);
  for (const raw of fs.readFileSync(ENV_FILE, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return (cache = env);
}

function isMissing(value: string | undefined): boolean {
  return !value || value.includes("PEGAR_AQUI");
}

/** Nombres (no valores) de las variables que faltan para crear y anular pedidos */
export function missingOrderSecrets(): string[] {
  const env = readEnv();
  return ORDER_SECRETS.filter((key) => isMissing(env[key]));
}

export function envValue(key: string): string {
  const value = readEnv()[key];
  if (isMissing(value)) throw new Error(`Falta ${key} en .env.local`);
  return value;
}
