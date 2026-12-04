import { Suspense } from "react";
import type { Metadata } from "next";
import catalog from "@/components/catalog/catalog.module.css";
import { ListingBody, ListingHeader, ListingSkeleton } from "@/components/catalog/listing";
import { publicPage } from "@/lib/seo/metadata";

// Canónica sin ?orden, filtros ni ?pagina (todas las variantes apuntan al listado base)
export const metadata: Metadata = publicPage({
  title: "Novedades",
  description: "Lo último que llegó a Audazia de nuestros talleres: cerámica, textiles, velas y cocina para la casa.",
  path: "/novedades",
});

// Todo el catálogo, ordenado por fecha de llegada por defecto
export default function NewArrivalsPage({ searchParams }: PageProps<"/novedades">) {
  return (
    <main className={catalog.main}>
      <ListingHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Novedades" }]}
        title="Novedades"
        description="Lo último que llegó de nuestros talleres."
      />
      <Suspense fallback={<ListingSkeleton />}>
        <ListingBody scope={{ kind: "all" }} searchParams={searchParams} pathname="/novedades" defaultSort="novedades" />
      </Suspense>
    </main>
  );
}
