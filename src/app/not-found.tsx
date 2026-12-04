import type { Metadata } from "next";
import { NotFoundContent } from "@/components/catalog/not-found-content";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SkipLink, SkipTarget } from "@/components/layout/skip-link";

export const metadata: Metadata = { title: "Página no encontrada" };

// URL que no coincide con ninguna ruta: queda fuera del layout (tienda), así que lleva su header y footer
export default function NotFound() {
  return (
    <>
      <SkipLink />
      <Header />
      <SkipTarget />
      <NotFoundContent />
      <Footer />
    </>
  );
}
