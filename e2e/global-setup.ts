import fs from "node:fs";
import path from "node:path";
import { missingOrderSecrets } from "./helpers/env";

// Antes de cada corrida: borra las sesiones de invitado de la corrida anterior (cada corrida crea las
// suyas, ver helpers/checkout.ts) y avisa si faltan secretos para los specs que crean pedidos.
export default function globalSetup() {
  const authDir = path.join(__dirname, ".auth");
  if (fs.existsSync(authDir)) {
    for (const file of fs.readdirSync(authDir)) {
      if (file.startsWith("invitado-") && file.endsWith(".json")) fs.rmSync(path.join(authDir, file));
    }
  }
  const missing = missingOrderSecrets();
  if (missing.length) {
    console.warn(
      `[e2e] Faltan ${missing.join(", ")} en .env.local: se omiten los specs que crean pedidos y el cupón.`,
    );
  }
}
