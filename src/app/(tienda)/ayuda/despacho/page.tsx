import type { Metadata } from "next";
import Link from "next/link";
import { FaqList, HelpNote, HelpPage, HelpSection, HelpText, RatesTable } from "@/components/help/help-page";
import { EXPRESS_CUTOFF_HOUR, SHIPPING_RATES } from "@/lib/checkout/shipping";
import { formatCLP } from "@/lib/format/clp";
import { DRAFT_UPDATED_AT } from "@/lib/help/pages";
import { publicPage } from "@/lib/seo/metadata";
import { STORE } from "@/lib/store";

export const metadata: Metadata = publicPage({
  title: "Despacho y plazos",
  description: `Cuánto cuesta el despacho, cuándo llega tu pedido y cómo seguirlo. Gratis sobre ${formatCLP(STORE.freeShippingThreshold)} a todo Chile, o retíralo sin costo en Las Condes.`,
  path: "/ayuda/despacho",
});

// Texto del template Contenido (Despacho y plazos) más el express y el retiro, que el dueño agregó
// después del diseño (reglas de negocio, Despacho). Los montos salen de las mismas constantes que el checkout.
export default function ShippingHelpPage() {
  const { pickup } = STORE;
  return (
    <HelpPage
      href="/ayuda/despacho"
      title="Despacho y plazos"
      lead="Cómo y cuándo llega tu pedido, cuánto cuesta y cómo seguirlo."
      updatedAt={DRAFT_UPDATED_AT}
      draft
    >
      <HelpSection id="donde" title="Dónde despachamos">
        <HelpText>
          Despachamos a todo Chile continental con Starken. Antes de pagar, en el checkout verás la fecha exacta de
          llegada para tu comuna.
        </HelpText>
      </HelpSection>

      <HelpSection id="plazos" title="Plazos y costos">
        <RatesTable
          rows={[
            { zone: "Región Metropolitana", time: "1 a 2 días hábiles", cost: formatCLP(SHIPPING_RATES.metropolitan) },
            { zone: "Regiones", time: "3 a 5 días hábiles", cost: formatCLP(SHIPPING_RATES.regions) },
            {
              zone: "Express, solo Región Metropolitana",
              time: `Día hábil siguiente si pagas antes de las ${EXPRESS_CUTOFF_HOUR}:00`,
              cost: formatCLP(SHIPPING_RATES.express),
            },
            { zone: `Retiro en ${pickup.name}`, time: "Desde el día hábil siguiente", cost: "Gratis", free: true },
            {
              zone: `Compras sobre ${formatCLP(STORE.freeShippingThreshold)}`,
              time: "Según tu zona",
              cost: "Gratis",
              free: true,
            },
          ]}
        />
        <HelpNote>
          Los días hábiles se cuentan desde que se confirma el pago. El despacho gratis se calcula sobre el total de los
          productos con el descuento del cupón, y no aplica al express.
        </HelpNote>
      </HelpSection>

      <HelpSection id="retiro" title="Retiro en tienda">
        <HelpText>
          Puedes retirar tu pedido sin costo en {pickup.name}, {pickup.address}. {pickup.hours}. {pickup.instructions}{" "}
          Te avisamos por correo cuando esté listo.
        </HelpText>
      </HelpSection>

      <HelpSection id="seguimiento" title="Seguimiento">
        <HelpText>
          Cuando tu pedido sale a despacho te enviamos un correo con el código de seguimiento. También lo encuentras en{" "}
          <Link href="/cuenta/pedidos">Mis pedidos</Link>.
        </HelpText>
      </HelpSection>

      <HelpSection id="preguntas" title="Preguntas frecuentes">
        <FaqList
          items={[
            {
              question: "¿Puedo cambiar la dirección después de comprar?",
              answer: (
                <p>
                  Sí, mientras tu pedido no salga a despacho. Escríbenos a{" "}
                  <a href={`mailto:${STORE.contactEmail}`}>{STORE.contactEmail}</a> con tu número de pedido y la nueva
                  dirección.
                </p>
              ),
            },
            {
              question: "¿Qué pasa si no hay nadie en casa?",
              answer: (
                <p>
                  Starken entrega entre las 9:00 y las 20:00. Si no hay nadie, intenta entregarlo una segunda vez el día
                  hábil siguiente. Si tampoco hay nadie, el paquete queda 5 días hábiles en la sucursal Starken más
                  cercana y te avisamos por correo para que lo retires.
                </p>
              ),
            },
            {
              question: "¿Mi pedido llega en una sola entrega?",
              answer: (
                <p>
                  Casi siempre. Si un producto sale de otra bodega, te avisamos por correo y el segundo envío no tiene
                  costo.
                </p>
              ),
            },
          ]}
        />
      </HelpSection>
    </HelpPage>
  );
}
