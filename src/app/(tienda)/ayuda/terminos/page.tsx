import type { Metadata } from "next";
import Link from "next/link";
import { HelpList, HelpPage, HelpSection, HelpText } from "@/components/help/help-page";
import { DRAFT_UPDATED_AT } from "@/lib/help/pages";
import { publicPage } from "@/lib/seo/metadata";
import { STORE } from "@/lib/store";

export const metadata: Metadata = publicPage({
  title: "Términos y condiciones",
  description: "Las condiciones para comprar en Audazia: precios, pagos, despacho, cambios y tus derechos como consumidor.",
  path: "/ayuda/terminos",
});

// Borrador del agente (03-12-2026), escrito a partir de las reglas que implementa la tienda. NO es
// asesoría legal: un abogado debe revisarlo antes de abrir (Ley 19.496 del Consumidor). Razón social,
// RUT y domicilio legal: datos reales del dueño (04-12-2026).
export default function TermsHelpPage() {
  const mail = <a href={`mailto:${STORE.contactEmail}`}>{STORE.contactEmail}</a>;
  return (
    <HelpPage
      href="/ayuda/terminos"
      title="Términos y condiciones"
      lead="Las condiciones para comprar en la tienda: precios, pagos, despacho, cambios y tus derechos."
      updatedAt={DRAFT_UPDATED_AT}
      draft
    >
      <HelpSection id="quienes" title="Quiénes somos">
        <HelpText>
          Esta tienda la opera {STORE.legalName}, RUT {STORE.rut}, con domicilio en {STORE.legalAddress}. Puedes
          escribirnos a {mail}. Al comprar aceptas
          estos términos y la <Link href="/ayuda/privacidad">política de privacidad</Link>.
        </HelpText>
      </HelpSection>

      <HelpSection id="cuenta" title="Tu cuenta">
        <HelpText>
          Puedes comprar como invitado o con una cuenta. Si creas una, eres responsable de mantener tu contraseña en
          reserva y de que tus datos estén al día. Puedes pedirnos eliminarla cuando quieras.
        </HelpText>
      </HelpSection>

      <HelpSection id="precios" title="Precios y productos">
        <HelpList
          items={[
            "Los precios están en pesos chilenos e incluyen IVA. El costo de despacho se muestra aparte, antes de pagar.",
            "El precio que pagas es el que ves al confirmar tu pedido. Si cambia después, no afecta a tu compra.",
            "El color de un producto puede verse un poco distinto según tu pantalla.",
          ]}
        />
      </HelpSection>

      <HelpSection id="pedidos" title="Pedidos y stock">
        <HelpText>
          Cuando confirmas tu pedido reservamos los productos para ti. Si el pago no se completa en el plazo indicado
          (30 minutos con tarjeta o Flow y 48 horas con transferencia), liberamos los productos y anulamos el pedido sin
          costo. El pedido queda confirmado cuando recibimos el pago, y te lo avisamos por correo.
        </HelpText>
        <HelpText>
          Si después de pagar no podemos entregarte un producto, por ejemplo porque se agotó, te avisamos y te
          devolvemos lo que pagaste por él.
        </HelpText>
      </HelpSection>

      <HelpSection id="pagos" title="Medios de pago">
        <HelpText>
          Aceptamos tarjetas de crédito y débito en Webpay Plus, otros medios en Flow y transferencia bancaria. Los
          datos de tu tarjeta los recibe directamente Webpay Plus o Flow: nosotros no los vemos ni los guardamos.
        </HelpText>
      </HelpSection>

      <HelpSection id="despacho" title="Despacho y retiro">
        <HelpText>
          Despachamos a todo Chile continental y ofrecemos retiro en {STORE.pickup.name}. Los plazos y costos están en{" "}
          <Link href="/ayuda/despacho">Despacho y plazos</Link>. Antes de pagar ves la fecha estimada de llegada; los
          días hábiles se cuentan desde que se confirma el pago.
        </HelpText>
      </HelpSection>

      <HelpSection id="cambios" title="Cambios, devoluciones y garantía">
        <HelpText>
          Tienes 30 días desde que recibes tu pedido para cambiar o devolver un producto sin uso, y la garantía legal de
          6 meses para productos con falla. El detalle está en{" "}
          <Link href="/ayuda/cambios-y-devoluciones">Cambios y devoluciones</Link>.
        </HelpText>
      </HelpSection>

      <HelpSection id="cupones" title="Cupones">
        <HelpText>
          Se puede usar un cupón por pedido. Cada cupón tiene su vigencia, y algunos piden una compra mínima o se pueden
          usar una cantidad limitada de veces. No se pueden cambiar por dinero.
        </HelpText>
      </HelpSection>

      <HelpSection id="opiniones" title="Opiniones">
        <HelpText>
          Puedes opinar sobre un producto que compraste con tu cuenta, una vez entregado el pedido. Publicamos tu opinión
          con tu nombre y tu comuna. Podemos ocultar opiniones con insultos, datos personales o que no traten del
          producto.
        </HelpText>
      </HelpSection>

      <HelpSection id="derechos" title="Tus derechos">
        <HelpText>
          Estos términos se rigen por las leyes de Chile, en especial la Ley 19.496 sobre Protección de los Derechos de
          los Consumidores. Nada de lo que dicen limita los derechos que te da esa ley. Si tienes un problema con una
          compra, escríbenos primero a {mail}; también puedes acudir al Servicio Nacional del Consumidor (Sernac).
        </HelpText>
      </HelpSection>

      <HelpSection id="cambios-terminos" title="Cambios a estos términos">
        <HelpText>
          Podemos actualizar estos términos. La fecha de arriba indica la última versión, y cada compra se rige por los
          términos vigentes el día en que la hiciste.
        </HelpText>
      </HelpSection>
    </HelpPage>
  );
}
