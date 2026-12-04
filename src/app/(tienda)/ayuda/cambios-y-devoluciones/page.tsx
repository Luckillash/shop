import type { Metadata } from "next";
import Link from "next/link";
import { FaqList, HelpList, HelpPage, HelpSection, HelpText } from "@/components/help/help-page";
import { DRAFT_UPDATED_AT } from "@/lib/help/pages";
import { publicPage } from "@/lib/seo/metadata";
import { STORE } from "@/lib/store";

export const metadata: Metadata = publicPage({
  title: "Cambios y devoluciones",
  description: "Tienes 30 días desde que recibes tu pedido para cambiar o devolver un producto. Te contamos cómo hacerlo.",
  path: "/ayuda/cambios-y-devoluciones",
});

// Borrador del agente (03-12-2026). Regla del diseño: cambios y devoluciones en 30 días desde que se
// recibe el pedido. Quién paga el despacho de vuelta y la garantía legal son propuestas para revisar
// (04-diseno/textos-propuestos.md, Páginas de Ayuda).
export default function ReturnsHelpPage() {
  const mail = <a href={`mailto:${STORE.contactEmail}`}>{STORE.contactEmail}</a>;
  return (
    <HelpPage
      href="/ayuda/cambios-y-devoluciones"
      title="Cambios y devoluciones"
      lead="Tienes 30 días desde que recibes tu pedido para cambiar o devolver un producto."
      updatedAt={DRAFT_UPDATED_AT}
      draft
    >
      <HelpSection id="plazo" title="Plazo y condiciones">
        <HelpText>
          Puedes cambiar o devolver cualquier producto dentro de los 30 días siguientes a la fecha en que recibiste tu
          pedido. Para que podamos recibirlo, el producto tiene que estar:
        </HelpText>
        <HelpList items={["Sin uso y en el mismo estado en que lo recibiste.", "Con su embalaje original y sus accesorios."]} />
      </HelpSection>

      <HelpSection id="como" title="Cómo hacer un cambio o una devolución">
        <HelpList
          items={[
            <>
              Escríbenos a {mail} con tu número de pedido, el producto y si prefieres un cambio o la devolución del
              dinero.
            </>,
            <>
              Te respondemos en menos de un día hábil con los pasos para enviarlo o para traerlo a {STORE.pickup.name} (
              {STORE.pickup.address}).
            </>,
            "Cuando recibimos el producto y revisamos que esté en buen estado, te enviamos el cambio o te devolvemos el dinero.",
          ]}
        />
      </HelpSection>

      <HelpSection id="reembolso" title="Devolución del dinero">
        <HelpText>
          Te devolvemos el dinero por el mismo medio con el que pagaste. Si pagaste con tarjeta, según tu banco puede
          tardar unos días hábiles en verse en tu estado de cuenta. Si pagaste por transferencia, te pedimos tus datos
          bancarios para devolvértelo.
        </HelpText>
      </HelpSection>

      <HelpSection id="fallas" title="Productos con falla">
        <HelpText>
          Si un producto llegó dañado o con una falla, escríbenos con una foto y tu número de pedido. Además de este
          plazo, tienes la garantía legal: dentro de los 6 meses siguientes a la compra puedes elegir entre la
          reparación, el cambio o la devolución del dinero, como indica la Ley de Protección de los Derechos de los
          Consumidores.
        </HelpText>
      </HelpSection>

      <HelpSection id="preguntas" title="Preguntas frecuentes">
        <FaqList
          items={[
            {
              question: "¿Quién paga el despacho de vuelta?",
              answer: (
                <p>
                  Si el producto llegó con una falla o no es el que pediste, nosotros. Si es un cambio porque no te
                  convenció, el despacho de vuelta es de tu cargo, o puedes traerlo sin costo a {STORE.pickup.name}.
                </p>
              ),
            },
            {
              question: "¿Puedo anular un pedido antes de que salga?",
              answer: (
                <p>
                  Sí. Escríbenos a {mail} con tu número de pedido. Si todavía no sale a despacho, lo anulamos y te
                  devolvemos el pago completo.
                </p>
              ),
            },
            {
              question: "¿Dónde veo el estado de mi pedido?",
              answer: (
                <p>
                  En <Link href="/cuenta/pedidos">Mis pedidos</Link>, o con el enlace del correo de confirmación si
                  compraste como invitado.
                </p>
              ),
            },
          ]}
        />
      </HelpSection>
    </HelpPage>
  );
}
