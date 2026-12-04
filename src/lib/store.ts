// Datos de la tienda que muestran el header, el footer y las reglas de despacho.
// Vienen del diseño y están marcados como ajustables: confirmarlos antes de producción.

/**
 * Buzón real de la tienda (T8). Con NEXT_PUBLIC_CONTACT_EMAIL definida, es el correo de contacto
 * que se muestra en todas partes, los correos lo llevan en `reply_to` y dicen *respóndenos* (el
 * texto del diseño). Sin ella: hola@almacen.cl (de ejemplo, no recibe nada) y *escríbenos a …*.
 * NEXT_PUBLIC_: queda fija en el build; en Vercel, redesplegar al cambiarla.
 */
const contactMailbox = parseMailbox(process.env.NEXT_PUBLIC_CONTACT_EMAIL);

function parseMailbox(value: string | undefined): string | null {
  const email = value?.trim().toLowerCase();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export const STORE = {
  name: "Audazia",
  /** Datos reales del dueño (04-12-2026, T22) */
  legalName: "Tecnologías Salazar SpA",
  rut: "78.564.976-1",
  /** Domicilio legal (04-12-2026): el mismo del retiro. Va en Términos y en Contacto */
  legalAddress: "Tajamar 223, Departamento 302, Las Condes, Región Metropolitana",
  contactEmail: contactMailbox ?? "hola@almacen.cl",
  /** El correo de contacto recibe las respuestas de los correos de la tienda (T8) */
  acceptsReplies: contactMailbox !== null,
  /** Despacho gratis sobre este subtotal (CLP) */
  freeShippingThreshold: 39990,
  /**
   * Retiro en tienda (D-014). Datos reales del dueño (2026-10-25).
   * place_order guarda la misma dirección en orders.shipping_address (ecommerce_schema.sql §11):
   * si cambia, hay que cambiar las dos.
   */
  pickup: {
    name: "Local Tajamar",
    street: "Tajamar 223",
    unit: "Departamento 302",
    commune: "Las Condes",
    /** "Tajamar 223, Departamento 302, Las Condes" */
    address: "Tajamar 223, Departamento 302, Las Condes",
    /** Días hábiles después del pago para que el pedido esté listo */
    readyInBusinessDays: 1,
    hours: "Lunes a viernes de 10:00 a 18:00 y sábados de 10:00 a 14:00",
    instructions: "Retira con tu RUT y número de pedido.",
  },
} as const;
