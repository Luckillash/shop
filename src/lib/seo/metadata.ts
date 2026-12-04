import type { Metadata } from "next";
import { formatCLP } from "@/lib/format/clp";
import { publicSiteUrl } from "@/lib/site-url";
import { STORE } from "@/lib/store";

// Metadata compartida de las páginas (títulos, Open Graph, canónicas y robots).
//
// Ojo: Next combina la metadata de los segmentos de forma superficial. Una página que define
// `openGraph` reemplaza el objeto entero del layout raíz, incluida la imagen de
// src/app/opengraph-image.tsx (que solo se suma en el segmento donde vive el archivo). Por eso
// `publicPage()` repite siteName, locale y type, y pone la imagen por defecto de forma explícita.

/** Si no hay NEXT_PUBLIC_SITE_URL ni VERCEL_URL: el puerto de `next dev` */
const FALLBACK_SITE_URL = "http://localhost:3000";

/** URL base del sitio para metadataBase, robots.txt y sitemap.xml (sin / final) */
export function siteUrl(): string {
  const url = publicSiteUrl();
  if (!url) return FALLBACK_SITE_URL;
  try {
    return new URL(url).origin === "null" ? FALLBACK_SITE_URL : url;
  } catch {
    return FALLBACK_SITE_URL;
  }
}

/** URL absoluta de una ruta de la tienda (para sitemap.xml) */
export function absoluteUrl(path: string): string {
  return `${siteUrl()}${path === "/" ? "" : path}`;
}

/** Imagen Open Graph de la marca (src/app/opengraph-image.tsx) */
export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${STORE.name} · Objetos para la casa`,
  type: "image/png",
} as const;

export const BASE_OPEN_GRAPH = {
  siteName: STORE.name,
  locale: "es_CL",
  type: "website",
} as const;

/** Las páginas privadas (carro, checkout, cuenta, pago, auth) no se indexan ni se siguen */
export const PRIVATE_ROBOTS = { index: false, follow: false } as const;

type OgImage = { url: string; alt?: string; width?: number; height?: number; type?: string };

/**
 * Metadata de una página pública e indexable: título, descripción, canónica (sin parámetros de
 * filtro, orden ni página) y Open Graph con la imagen de la marca o las que se pasen. og:title y
 * og:description salen del título y la descripción de la página (Next los hereda si faltan), y
 * Twitter los toma de Open Graph (card `summary_large_image` del layout raíz).
 */
export function publicPage({
  title,
  description,
  path,
  images,
}: {
  title?: Metadata["title"];
  description: string;
  path: string;
  images?: OgImage[];
}): Metadata {
  return {
    ...(title !== undefined ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      ...BASE_OPEN_GRAPH,
      description,
      url: path,
      images: images && images.length > 0 ? images : [DEFAULT_OG_IMAGE],
    },
  };
}

/**
 * URL de una foto de producto apta para Open Graph. Las de Supabase Storage (JPEG, PNG, WebP) van
 * tal cual. placehold.co responde SVG, que Facebook, WhatsApp y X no muestran: se pide en PNG
 * (`/png` al final de la ruta, sin tocar el texto de la query).
 */
export function ogImageUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "placehold.co") return url;
    if (/\/(png|jpe?g|webp|gif)$/i.test(parsed.pathname) || /\.(png|jpe?g|webp|gif)$/i.test(parsed.pathname)) {
      return url;
    }
    parsed.pathname = `${parsed.pathname.replace(/\/+$/, "").replace(/\.svg$/i, "")}/png`;
    return parsed.toString();
  } catch {
    return url;
  }
}

/** Precio para la descripción de la Ficha: *$19.990*, *Desde $12.490* u *Oferta $9.990, antes $14.990* */
export function productPriceText(prices: number[], compareAt: number | null): string | null {
  if (prices.length === 0) return null;
  const min = Math.min(...prices);
  const from = prices.some((p) => p !== min) ? "Desde " : "";
  if (compareAt != null && compareAt > min) return `Oferta ${from.toLowerCase()}${formatCLP(min)}, antes ${formatCLP(compareAt)}`;
  return `${from}${formatCLP(min)}`;
}

/** Descripción de una categoría: la de la BD (o una genérica) y el despacho gratis */
export function categoryDescription(category: { name: string; description: string | null }): string {
  const text = category.description?.trim() || `${category.name} de talleres de Chile en ${STORE.name}`;
  const sentence = /[.!?…]$/.test(text) ? text : `${text}.`;
  return `${sentence} Despacho gratis sobre ${formatCLP(STORE.freeShippingThreshold)} a todo Chile.`;
}

/** Descripción de la Ficha: la del producto (o una genérica), el precio y el despacho gratis */
export function productDescription(product: {
  name: string;
  description: string | null;
  prices: number[];
  compareAt: number | null;
}): string {
  const text = product.description?.trim() || `${product.name} en ${STORE.name}.`;
  const sentence = /[.!?…]$/.test(text) ? text : `${text}.`;
  const price = productPriceText(product.prices, product.compareAt);
  const shipping = `Despacho gratis sobre ${formatCLP(STORE.freeShippingThreshold)}.`;
  return [sentence, price ? `${price}.` : null, shipping].filter(Boolean).join(" ");
}
