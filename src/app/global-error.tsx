"use client";

import { ErrorContent } from "@/components/layout/error-content";
import "./globals.css";

// Error en el layout raíz: reemplaza todo el documento, así que lleva su propio <html> y <body>
// (sin las fuentes de next/font: usa los fallbacks de globals.css)
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-CL">
      <body>
        <title>Algo falló · Audazia</title>
        <ErrorContent error={error} retry={retry} />
      </body>
    </html>
  );
}
