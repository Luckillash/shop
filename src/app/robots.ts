import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/metadata";

// robots.txt. Las rutas privadas (carro, checkout, pago, cuenta, ingreso, administración, API) no
// se rastrean; además llevan noindex en su metadata. /buscar no está aquí a propósito: lleva
// `noindex, follow`, y un Disallow impediría que los buscadores vean ese noindex.
// Los despliegues de preview de Vercel no se rastrean.
const PRIVATE_PATHS = ["/carro", "/checkout", "/pedido/", "/cuenta", "/ingresar", "/auth/", "/admin", "/api/", "/diseno"];

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === "preview") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
