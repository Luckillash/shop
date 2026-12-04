import type { Metadata } from "next";
import Link from "next/link";
import { HelpList, HelpPage, HelpSection, HelpText } from "@/components/help/help-page";
import { DRAFT_UPDATED_AT } from "@/lib/help/pages";
import { publicPage } from "@/lib/seo/metadata";
import { STORE } from "@/lib/store";

export const metadata: Metadata = publicPage({
  title: "Contacto",
  description: "Escríbenos y te respondemos en menos de un día hábil.",
  path: "/ayuda/contacto",
});

// Borrador del agente (03-12-2026). Solo datos que ya tiene la tienda: el correo (T8, buzón real con
// NEXT_PUBLIC_CONTACT_EMAIL), el retiro en Local Tajamar, la razón social y el domicilio legal. Sin
// teléfono ni WhatsApp.
export default function ContactHelpPage() {
  const { pickup } = STORE;
  return (
    <HelpPage
      href="/ayuda/contacto"
      title="Contacto"
      lead="Escríbenos y te respondemos en menos de un día hábil."
      updatedAt={DRAFT_UPDATED_AT}
      draft
      hideContact
    >
      <HelpSection id="correo" title="Por correo">
        <HelpText>
          Escríbenos a <a href={`mailto:${STORE.contactEmail}`}>{STORE.contactEmail}</a>. Si tu consulta es sobre un
          pedido, incluye el número de pedido: lo encuentras en el correo de confirmación y en{" "}
          <Link href="/cuenta/pedidos">Mis pedidos</Link>.
        </HelpText>
      </HelpSection>

      <HelpSection id="retiro" title="Retiro de pedidos">
        <HelpText>
          {pickup.name}, {pickup.address}.
        </HelpText>
        <HelpList items={[pickup.hours + ".", pickup.instructions]} />
      </HelpSection>

      <HelpSection id="antes" title="Antes de escribirnos">
        <HelpList
          items={[
            <>
              Plazos, costos y seguimiento: <Link href="/ayuda/despacho">Despacho y plazos</Link>.
            </>,
            <>
              Cambios, devoluciones y productos con falla:{" "}
              <Link href="/ayuda/cambios-y-devoluciones">Cambios y devoluciones</Link>.
            </>,
            <>
              Pagos, cupones y tu cuenta: <Link href="/ayuda/preguntas-frecuentes">Preguntas frecuentes</Link>.
            </>,
          ]}
        />
      </HelpSection>

      <HelpSection id="empresa" title="Datos de la empresa">
        <HelpText>
          {STORE.legalName} · RUT {STORE.rut}
        </HelpText>
        <HelpText>Domicilio legal: {STORE.legalAddress}</HelpText>
      </HelpSection>
    </HelpPage>
  );
}
