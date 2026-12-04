import { afterEach, describe, expect, test, vi } from "vitest";
import { categoryDescription, DEFAULT_OG_IMAGE, ogImageUrl, productDescription, productPriceText, publicPage, siteUrl } from "./metadata";

afterEach(() => vi.unstubAllEnvs());

describe("siteUrl", () => {
  test("usa NEXT_PUBLIC_SITE_URL sin la / final", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://audazia.dev/");
    expect(siteUrl()).toBe("https://audazia.dev");
  });

  test("sin variables cae en localhost:3000", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
  });

  test("una URL inválida cae en localhost:3000 en vez de romper la metadata", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "audazia.dev");
    vi.stubEnv("VERCEL_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});

describe("publicPage", () => {
  test("canónica y og:url con la ruta, y la imagen de la marca por defecto", () => {
    const meta = publicPage({ title: "Ofertas", description: "Rebajas.", path: "/ofertas" });
    expect(meta.alternates?.canonical).toBe("/ofertas");
    expect(meta.openGraph).toMatchObject({
      siteName: "Audazia",
      locale: "es_CL",
      type: "website",
      url: "/ofertas",
      description: "Rebajas.",
      images: [DEFAULT_OG_IMAGE],
    });
  });

  test("sin título no pisa el del layout", () => {
    expect(publicPage({ description: "x", path: "/" })).not.toHaveProperty("title");
  });

  test("con imágenes propias no agrega la de la marca", () => {
    const meta = publicPage({ description: "x", path: "/p", images: [{ url: "https://cdn.test/a.jpg" }] });
    expect(meta.openGraph?.images).toEqual([{ url: "https://cdn.test/a.jpg" }]);
  });
});

describe("ogImageUrl", () => {
  test("placehold.co se pide en PNG y conserva el texto", () => {
    expect(ogImageUrl("https://placehold.co/1200x1500/ece8df/5c564d?text=Coj%C3%ADn+de+lino")).toBe(
      "https://placehold.co/1200x1500/ece8df/5c564d/png?text=Coj%C3%ADn+de+lino",
    );
  });

  test("placehold.co que ya pide un formato raster no cambia", () => {
    expect(ogImageUrl("https://placehold.co/600x400/png")).toBe("https://placehold.co/600x400/png");
  });

  test("las URL de Supabase Storage van tal cual", () => {
    const url = "https://nswchmyzgcutyehhuche.supabase.co/storage/v1/object/public/product-images/taza.jpg";
    expect(ogImageUrl(url)).toBe(url);
  });
});

describe("categoryDescription", () => {
  test("la de la BD con punto final y el despacho gratis", () => {
    expect(categoryDescription({ name: "Cocina", description: "Tablas y utensilios" })).toBe(
      "Tablas y utensilios. Despacho gratis sobre $39.990 a todo Chile.",
    );
  });

  test("sin descripción usa una genérica", () => {
    expect(categoryDescription({ name: "Velas", description: null })).toBe(
      "Velas de talleres de Chile en Audazia. Despacho gratis sobre $39.990 a todo Chile.",
    );
  });
});

describe("productDescription", () => {
  test("descripción, precio único y despacho gratis", () => {
    expect(
      productDescription({ name: "Cojín de lino", description: "Funda de lino lavado", prices: [19990], compareAt: null }),
    ).toBe("Funda de lino lavado. $19.990. Despacho gratis sobre $39.990.");
  });

  test("varios precios: desde el menor; oferta con el precio normal", () => {
    expect(productPriceText([12490, 14990], null)).toBe("Desde $12.490");
    expect(productPriceText([9990], 14990)).toBe("Oferta $9.990, antes $14.990");
    expect(productPriceText([9990, 11990], 14990)).toBe("Oferta desde $9.990, antes $14.990");
  });

  test("sin descripción ni variantes", () => {
    expect(productDescription({ name: "Taza", description: null, prices: [], compareAt: null })).toBe(
      "Taza en Audazia. Despacho gratis sobre $39.990.",
    );
  });
});
