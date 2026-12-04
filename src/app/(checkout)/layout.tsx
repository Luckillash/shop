import type { ReactNode } from "react";
import type { Metadata } from "next";
import { CheckoutFooter } from "@/components/layout/checkout-footer";
import { CheckoutHeader } from "@/components/layout/checkout-header";
import { SkipLink, SkipTarget } from "@/components/layout/skip-link";
import { PRIVATE_ROBOTS } from "@/lib/seo/metadata";

// Respaldo: cada página ya lleva noindex, pero así una página nueva del grupo tampoco se indexa
export const metadata: Metadata = { robots: PRIVATE_ROBOTS };

// Checkout y resultado del pago: header y footer reducidos, sin navegación.
// Las páginas (/checkout, /pedido/[id]) llegan en las fases 5 y 6.
export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <CheckoutHeader />
      <SkipTarget />
      {children}
      <CheckoutFooter />
    </>
  );
}
