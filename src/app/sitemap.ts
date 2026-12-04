import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { getCategories, getSitemapProducts } from "@/lib/catalog/queries";
import { HELP_MENU } from "@/lib/help/pages";
import { absoluteUrl } from "@/lib/seo/metadata";

// sitemap.xml: Inicio, Novedades, Ofertas, categorías, productos activos y Ayuda. Lee el catálogo
// con las mismas funciones cacheadas que las páginas (cliente anónimo de Supabase). Con
// 'use cache' se prerenderiza (○) y se regenera cada hora o al invalidar products o categories.
// Las URL van sin parámetros: son las canónicas de cada página.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "categories");

  const [categories, products] = await Promise.all([getCategories(), getSitemapProducts()]);
  // El menú de Ayuda incluye Seguimiento de pedido (/cuenta/pedidos), que es privada
  const helpPages = HELP_MENU.filter((link) => link.href.startsWith("/ayuda/"));

  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/novedades"), changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/ofertas"), changeFrequency: "daily", priority: 0.8 },
    ...categories.map((c) => ({
      url: absoluteUrl(`/categorias/${c.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((p) => ({
      url: absoluteUrl(`/productos/${p.slug}`),
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...helpPages.map((link) => ({
      url: absoluteUrl(link.href),
      changeFrequency: "monthly" as const,
      priority: 0.3,
    })),
  ];
}
