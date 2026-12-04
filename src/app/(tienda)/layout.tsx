import type { ReactNode } from "react";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SkipLink, SkipTarget } from "@/components/layout/skip-link";

// Páginas de la tienda: header y footer completos, y el drawer del carro
export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <Header />
      <SkipTarget />
      {children}
      <Footer />
      <CartDrawer />
    </>
  );
}
