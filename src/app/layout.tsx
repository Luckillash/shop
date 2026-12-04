import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { formatCLP } from "@/lib/format/clp";
import { BASE_OPEN_GRAPH, siteUrl } from "@/lib/seo/metadata";
import { STORE } from "@/lib/store";
import "./globals.css";

// Las variables de next/font se combinan con los fallbacks en globals.css (--font-display, --font-sans)
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz"],
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

// Base de toda la tienda. Sin canónica aquí: se heredaría en todas las páginas. La imagen Open
// Graph sale de opengraph-image.tsx; las páginas que definen openGraph usan publicPage()
// (src/lib/seo/metadata.ts), porque Next reemplaza el objeto entero.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Audazia · Objetos para la casa",
    template: "%s · Audazia",
  },
  description: `Cerámica, textiles, velas y cocina hechos por talleres de Chile. Despacho gratis sobre ${formatCLP(STORE.freeShippingThreshold)} a todo Chile.`,
  applicationName: STORE.name,
  openGraph: { ...BASE_OPEN_GRAPH },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CL" className={`${bricolage.variable} ${instrument.variable}`}>
      <body>{children}</body>
    </html>
  );
}
