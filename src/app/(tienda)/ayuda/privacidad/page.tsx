import type { Metadata } from "next";
import { HelpList, HelpPage, HelpSection, HelpText } from "@/components/help/help-page";
import { DRAFT_UPDATED_AT } from "@/lib/help/pages";
import { publicPage } from "@/lib/seo/metadata";
import { STORE } from "@/lib/store";

export const metadata: Metadata = publicPage({
  title: "Política de privacidad",
  description: "Qué datos personales guardamos, para qué los usamos, con quién los compartimos y cómo ejercer tus derechos.",
  path: "/ayuda/privacidad",
});

// Borrador del agente (03-12-2026) que describe lo que hace la tienda hoy (cuentas e invitados en
// Supabase, pagos en Webpay Plus y Flow, correos con Resend, sitio en Vercel, captcha de Cloudflare
// Turnstile en los formularios de acceso desde el 04-12-2026, sin analítica ni publicidad). NO es asesoría legal: un abogado debe revisarlo (Ley 19.628 y su reforma, Ley 21.719).
// Si se agrega un servicio que recibe datos (analítica, newsletter), actualizar aquí.
export default function PrivacyHelpPage() {
  const mail = <a href={`mailto:${STORE.contactEmail}`}>{STORE.contactEmail}</a>;
  return (
    <HelpPage
      href="/ayuda/privacidad"
      title="Política de privacidad"
      lead="Qué datos personales guardamos, para qué los usamos, con quién los compartimos y cómo ejercer tus derechos."
      updatedAt={DRAFT_UPDATED_AT}
      draft
    >
      <HelpSection id="responsable" title="Quién es responsable">
        <HelpText>
          {STORE.legalName}, RUT {STORE.rut}, es responsable de los datos que nos das en esta tienda. Para cualquier
          consulta sobre tus datos, escríbenos a {mail}.
        </HelpText>
      </HelpSection>

      <HelpSection id="datos" title="Qué datos guardamos">
        <HelpList
          items={[
            "Para tu pedido: tu nombre, correo, teléfono, dirección de despacho y los productos que compraste.",
            "Si creas una cuenta: además, tu contraseña (cifrada, nunca la vemos), tus direcciones guardadas, tus favoritos, tus opiniones y, si nos lo das, tu RUT.",
            "Del pago: el medio que usaste, el estado y el monto. Los datos de tu tarjeta los recibe directamente Webpay Plus o Flow: nosotros no los vemos ni los guardamos.",
            "Para la seguridad del sitio: la dirección IP de tu conexión, para limitar los intentos repetidos de ingreso, de cupones y de pago.",
            "Al ingresar, crear una cuenta, recuperar tu contraseña o comprar como invitado: datos técnicos de tu navegador y de tu conexión, que Cloudflare revisa para comprobar que no eres un robot.",
          ]}
        />
      </HelpSection>

      <HelpSection id="para-que" title="Para qué los usamos">
        <HelpList
          items={[
            "Procesar tu pedido, despacharlo y avisarte por correo de cada paso.",
            "Atender tus consultas, cambios y devoluciones.",
            "Cumplir nuestras obligaciones legales y tributarias.",
            "Enviarte novedades y ofertas, solo si aceptaste recibirlas. Puedes dejar de recibirlas cuando quieras.",
          ]}
        />
        <HelpText>No vendemos tus datos ni los usamos para publicidad de terceros.</HelpText>
      </HelpSection>

      <HelpSection id="con-quien" title="Con quién los compartimos">
        <HelpText>Solo con los servicios que necesitamos para operar la tienda, y solo los datos que cada uno necesita:</HelpText>
        <HelpList
          items={[
            "Transbank (Webpay Plus) y Flow, para procesar tu pago.",
            "La empresa de transporte (Starken u otra), tu nombre, dirección y teléfono para entregar el pedido.",
            "Supabase, donde guardamos la base de datos y las cuentas.",
            "Vercel, que aloja el sitio, y Resend, que envía nuestros correos.",
            "Cloudflare (Turnstile), que comprueba que no eres un robot en los formularios de acceso.",
          ]}
        />
        <HelpText>
          Algunos de estos servicios guardan los datos en servidores fuera de Chile, con medidas de seguridad propias.
          También entregamos datos a una autoridad cuando la ley lo exige.
        </HelpText>
      </HelpSection>

      <HelpSection id="cookies" title="Cookies y almacenamiento en tu navegador">
        <HelpText>
          Usamos solo lo necesario para que la tienda funcione: una cookie para mantener tu sesión, el carro guardado en
          tu navegador y una cookie con tu comuna para mostrarte la fecha de llegada. En los formularios de acceso,
          Cloudflare carga su verificación anti-robots, que no se usa para publicidad. No usamos cookies de publicidad ni
          de seguimiento de terceros.
        </HelpText>
      </HelpSection>

      <HelpSection id="tiempo" title="Cuánto tiempo los guardamos">
        <HelpText>
          Guardamos los datos de tus pedidos el tiempo que exige la ley tributaria. Los datos de tu cuenta, hasta que
          nos pidas eliminarla. Si compras como invitado y no terminas ningún pedido, borramos esa sesión después de 30
          días sin actividad.
        </HelpText>
      </HelpSection>

      <HelpSection id="derechos" title="Tus derechos">
        <HelpText>
          Puedes pedirnos acceder a tus datos, corregirlos, eliminarlos u oponerte a que los usemos. Escríbenos a {mail}{" "}
          desde el correo con el que compraste y te respondemos en menos de un día hábil. Tu nombre, teléfono y
          direcciones también los puedes cambiar en tu cuenta.
        </HelpText>
      </HelpSection>

      <HelpSection id="cambios" title="Cambios a esta política">
        <HelpText>
          Si cambiamos esta política, actualizamos la fecha de arriba. Si el cambio es importante, te avisamos por
          correo.
        </HelpText>
      </HelpSection>
    </HelpPage>
  );
}
