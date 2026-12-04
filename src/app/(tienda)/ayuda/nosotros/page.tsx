import type { Metadata } from "next";
import Link from "next/link";
import { HelpPage, HelpSection, HelpText } from "@/components/help/help-page";
import { DRAFT_UPDATED_AT } from "@/lib/help/pages";
import { publicPage } from "@/lib/seo/metadata";
import { STORE } from "@/lib/store";

export const metadata: Metadata = publicPage({
  title: "Nosotros",
  description: "Objetos para la casa: cerámica, textiles, velas y cocina, elegidos para el uso de todos los días.",
  path: "/ayuda/nosotros",
});

// Borrador mínimo del agente (03-12-2026): sin historia ni datos que no haya dado el dueño. La frase
// de la marca es la del footer (template Footer). El dueño reemplaza este texto por el suyo.
export default function AboutHelpPage() {
  return (
    <HelpPage
      href="/ayuda/nosotros"
      title="Nosotros"
      lead="Objetos para la casa: cerámica, textiles, velas y cocina, elegidos para el uso de todos los días."
      updatedAt={DRAFT_UPDATED_AT}
      draft
    >
      <HelpSection id="que-hacemos" title="Qué hacemos">
        <HelpText>
          En {STORE.name} elegimos objetos para la casa pensando en el uso diario: piezas que se ven bien, duran y se
          disfrutan todos los días. Publicamos el precio, el costo de despacho y la fecha de llegada antes de que
          pagues.
        </HelpText>
      </HelpSection>

      <HelpSection id="donde" title="Dónde estamos">
        <HelpText>
          Despachamos a todo Chile continental, y puedes retirar tu pedido sin costo en {STORE.pickup.name},{" "}
          {STORE.pickup.address}. Revisa <Link href="/ayuda/despacho">Despacho y plazos</Link>.
        </HelpText>
      </HelpSection>
    </HelpPage>
  );
}
