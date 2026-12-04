import type { Metadata } from "next";
import Link from "next/link";
import { FaqList, HelpList, HelpPage, HelpSection } from "@/components/help/help-page";
import { formatCLP } from "@/lib/format/clp";
import { DRAFT_UPDATED_AT } from "@/lib/help/pages";
import { publicPage } from "@/lib/seo/metadata";
import { STORE } from "@/lib/store";

export const metadata: Metadata = publicPage({
  title: "Preguntas frecuentes",
  description: "Respuestas sobre compras, pagos, despacho, cambios y tu cuenta en Audazia.",
  path: "/ayuda/preguntas-frecuentes",
});

// Borrador del agente (03-12-2026) con las reglas que ya implementa la tienda.
export default function FaqHelpPage() {
  return (
    <HelpPage
      href="/ayuda/preguntas-frecuentes"
      title="Preguntas frecuentes"
      lead="Respuestas sobre compras, pagos, despacho, cambios y tu cuenta."
      updatedAt={DRAFT_UPDATED_AT}
      draft
    >
      <HelpSection id="compras" title="Compras y pagos">
        <FaqList
          items={[
            {
              question: "¿Necesito una cuenta para comprar?",
              answer: (
                <p>
                  No. Puedes comprar como invitado y, al terminar, crear tu cuenta con el mismo correo para ver tus
                  pedidos en Mis pedidos.
                </p>
              ),
            },
            {
              question: "¿Cómo puedo pagar?",
              answer: (
                <>
                  <p>Tienes tres opciones:</p>
                  <HelpList
                    items={[
                      "Tarjeta de crédito o débito: pagas en Webpay Plus, de Transbank.",
                      "Otros medios con Flow: pagas en Flow con el medio que elijas allí.",
                      "Transferencia bancaria: te enviamos los datos por correo y reservamos tu pedido por 48 horas.",
                    ]}
                  />
                </>
              ),
            },
            {
              question: "¿Qué pasa si mi pago es rechazado?",
              answer: (
                <p>
                  Tu pedido no se pierde: guardamos los productos, la dirección y el despacho, y no se hace ningún
                  cargo. Puedes intentarlo otra vez o pagar con otro medio desde la misma página.
                </p>
              ),
            },
            {
              question: "¿Qué pasa si no alcanzo a transferir?",
              answer: (
                <p>
                  Si no recibimos la transferencia dentro de las 48 horas, liberamos los productos y anulamos el pedido
                  sin costo para ti. Te avisamos por correo.
                </p>
              ),
            },
            {
              question: "¿Cómo uso un cupón?",
              answer: (
                <p>
                  Escríbelo en el carro y presiona Aplicar cupón. Se puede usar un cupón por pedido, y algunos piden una
                  compra mínima.
                </p>
              ),
            },
          ]}
        />
      </HelpSection>

      <HelpSection id="despacho" title="Despacho y retiro">
        <FaqList
          openFirst={false}
          items={[
            {
              question: "¿Cuánto cuesta el despacho?",
              answer: (
                <p>
                  Es gratis sobre {formatCLP(STORE.freeShippingThreshold)}. Si no, depende de tu zona: revisa{" "}
                  <Link href="/ayuda/despacho">Despacho y plazos</Link>. En el checkout ves el costo y la fecha de
                  llegada antes de pagar.
                </p>
              ),
            },
            {
              question: "¿Puedo retirar mi pedido?",
              answer: (
                <p>
                  Sí, sin costo, en {STORE.pickup.name}, {STORE.pickup.address}. Elige Retiro en tienda en el checkout.
                </p>
              ),
            },
            {
              question: "¿Cómo sigo mi pedido?",
              answer: (
                <p>
                  Cuando sale a despacho te enviamos el código de seguimiento por correo. También lo ves en{" "}
                  <Link href="/cuenta/pedidos">Mis pedidos</Link>.
                </p>
              ),
            },
          ]}
        />
      </HelpSection>

      <HelpSection id="cambios" title="Cambios y devoluciones">
        <FaqList
          openFirst={false}
          items={[
            {
              question: "¿Puedo cambiar o devolver un producto?",
              answer: (
                <p>
                  Sí, dentro de los 30 días siguientes a la entrega, sin uso y con su embalaje. Los pasos están en{" "}
                  <Link href="/ayuda/cambios-y-devoluciones">Cambios y devoluciones</Link>.
                </p>
              ),
            },
          ]}
        />
      </HelpSection>

      <HelpSection id="cuenta" title="Tu cuenta">
        <FaqList
          openFirst={false}
          items={[
            {
              question: "Olvidé mi contraseña",
              answer: (
                <p>
                  En <Link href="/ingresar">Ingresar</Link>, elige ¿Olvidaste tu contraseña? y te enviamos un enlace para
                  crear una nueva.
                </p>
              ),
            },
            {
              question: "¿Cómo elimino mi cuenta?",
              answer: (
                <p>
                  Escríbenos a <a href={`mailto:${STORE.contactEmail}`}>{STORE.contactEmail}</a> desde el correo de tu
                  cuenta y la eliminamos.
                </p>
              ),
            },
          ]}
        />
      </HelpSection>
    </HelpPage>
  );
}
