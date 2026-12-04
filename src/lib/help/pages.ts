// Páginas de Ayuda (template Contenido). Cada una vive en src/app/(tienda)/ayuda/<slug>/page.tsx con
// su texto; aquí está el menú lateral, que también ofrece *Seguimiento de pedido* (Mis pedidos).

export type HelpLink = { href: string; label: string };

/** Menú de Ayuda, en el orden del template (más Política de privacidad y Nosotros, que enlaza el footer) */
export const HELP_MENU: HelpLink[] = [
  { href: "/ayuda/despacho", label: "Despacho y plazos" },
  { href: "/ayuda/cambios-y-devoluciones", label: "Cambios y devoluciones" },
  { href: "/cuenta/pedidos", label: "Seguimiento de pedido" },
  { href: "/ayuda/preguntas-frecuentes", label: "Preguntas frecuentes" },
  { href: "/ayuda/terminos", label: "Términos y condiciones" },
  { href: "/ayuda/privacidad", label: "Política de privacidad" },
  { href: "/ayuda/contacto", label: "Contacto" },
  { href: "/ayuda/nosotros", label: "Nosotros" },
];

/** Adónde lleva *Ayuda* en las migas (next.config.ts redirige /ayuda a esta página) */
export const HELP_HOME = "/ayuda/preguntas-frecuentes";

/**
 * Fecha de *Actualizado el …* de los borradores del agente (03-12-2026). Cuando el dueño apruebe o
 * cambie el texto de una página, poner la fecha de ese día en la página y quitarle `draft`.
 */
export const DRAFT_UPDATED_AT = "2026-12-03";
