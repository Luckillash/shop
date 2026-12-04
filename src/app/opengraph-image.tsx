import { ImageResponse } from "next/og";
import { formatCLP } from "@/lib/format/clp";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/metadata";
import { STORE } from "@/lib/store";

// Imagen Open Graph de la marca (1200 × 630) para las páginas sin imagen propia. Sin datos ni
// APIs de request: se genera una vez en el build. Usa la fuente por defecto de next/og (sin
// descargar Bricolage ni Instrument). Colores de los tokens de globals.css (tema claro).
export const alt = DEFAULT_OG_IMAGE.alt;
export const size = { width: DEFAULT_OG_IMAGE.width, height: DEFAULT_OG_IMAGE.height };
export const contentType = DEFAULT_OG_IMAGE.type;

const TOKENS = {
  surface: "#f7f5f0",
  ink: "#1b1a17",
  inkMuted: "#5c564d",
  brand: "#1f5a44",
  brandSoft: "#e0ede6",
  onBrand: "#ffffff",
};

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: TOKENS.surface,
          color: TOKENS.ink,
          padding: "72px 80px",
          borderBottom: `24px solid ${TOKENS.brand}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: TOKENS.brand,
              color: TOKENS.onBrand,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            A
          </div>
          <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>{STORE.name}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, maxWidth: 900 }}>
            Objetos para la casa, hechos con calma
          </div>
          <div style={{ fontSize: 34, color: TOKENS.inkMuted }}>Cerámica, textiles, velas y cocina de talleres de Chile</div>
        </div>

        <div style={{ display: "flex" }}>
          <div
            style={{
              display: "flex",
              background: TOKENS.brandSoft,
              color: TOKENS.brand,
              borderRadius: 9999,
              padding: "12px 28px",
              fontSize: 28,
              fontWeight: 600,
            }}
          >
            {`Despacho gratis sobre ${formatCLP(STORE.freeShippingThreshold)}`}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
