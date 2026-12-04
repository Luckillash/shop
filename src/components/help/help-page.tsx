import type { ReactNode } from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { formatLongDate } from "@/lib/format/dates";
import { HELP_HOME, HELP_MENU } from "@/lib/help/pages";
import { STORE } from "@/lib/store";
import styles from "./help.module.css";

type HelpPageProps = {
  /** Ruta de la página, para marcarla en el menú */
  href: string;
  title: string;
  lead: string;
  /** Fecha de *Actualizado el …* (AAAA-MM-DD, hora de Chile) */
  updatedAt: string;
  /** Texto propuesto por el agente que el dueño todavía no aprueba: muestra un aviso arriba */
  draft?: boolean;
  /** Sin el Notice de contacto del final (la página Contacto) */
  hideContact?: boolean;
  children: ReactNode;
};

// Template Contenido: migas, menú de Ayuda (en móvil, *Tema: …* desplegable) y un artículo de
// hasta 760 px con el título, la fecha de actualización, las secciones y el Notice de contacto.
export function HelpPage({ href, title, lead, updatedAt, draft, hideContact, children }: HelpPageProps) {
  const updated = formatLongDate(new Date(`${updatedAt}T12:00:00-03:00`));

  return (
    <main className={styles.main}>
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Ayuda", href: HELP_HOME }, { label: title }]} />

      <details className={styles.topics}>
        <summary className={styles.topicsSummary}>
          <span>
            <span className={styles.topicsLabel}>Tema: </span>
            <strong>{title}</strong>
          </span>
          <Icon name="chevronDown" size={20} className={styles.chevron} />
        </summary>
        <HelpMenu current={href} />
      </details>

      <div className={styles.layout}>
        <nav aria-label="Temas de ayuda" className={styles.aside}>
          <h2 className={styles.asideTitle}>Ayuda</h2>
          <HelpMenu current={href} />
        </nav>

        <article className={styles.article}>
          <header className={styles.header}>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.lead}>{lead}</p>
            <p className={styles.updated}>Actualizado el {updated}</p>
          </header>

          {draft && (
            <Notice tone="warning" title="Texto en revisión">
              Este texto es provisional y puede cambiar antes de que abramos la tienda.
            </Notice>
          )}

          {children}

          {!hideContact && (
            <Notice title="¿No encontraste lo que buscabas?">
              <span className={styles.block}>
                Escríbenos a <a href={`mailto:${STORE.contactEmail}`}>{STORE.contactEmail}</a> y te respondemos en
                menos de un día hábil.
              </span>
              <Link href="/ayuda/contacto" className={styles.noticeLink}>
                Ir a contacto
              </Link>
            </Notice>
          )}
        </article>
      </div>
    </main>
  );
}

function HelpMenu({ current }: { current: string }) {
  return (
    <ul className={styles.menu}>
      {HELP_MENU.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className={styles.menuLink}
            aria-current={item.href === current ? "page" : undefined}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Sección del artículo: h2 + contenido */
export function HelpSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={styles.section}>
      <h2 id={id} className={styles.sectionTitle}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Párrafo del cuerpo (hasta 70 caracteres por línea) */
export function HelpText({ children }: { children: ReactNode }) {
  return <p className={styles.text}>{children}</p>;
}

/** Lista con viñetas del cuerpo */
export function HelpList({ items }: { items: ReactNode[] }) {
  return (
    <ul className={styles.list}>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** Nota chica bajo una tabla o una sección */
export function HelpNote({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}

export type Faq = { question: string; answer: ReactNode };

/** Preguntas frecuentes en <details>; la primera abierta, como en el template */
export function FaqList({ items, openFirst = true }: { items: Faq[]; openFirst?: boolean }) {
  return (
    <div className={styles.faq}>
      {items.map((item, i) => (
        <details key={item.question} className={styles.faqItem} open={openFirst && i === 0}>
          <summary className={styles.faqQuestion}>
            {item.question}
            <Icon name="chevronDown" size={20} className={styles.chevron} />
          </summary>
          <div className={styles.faqAnswer}>{item.answer}</div>
        </details>
      ))}
    </div>
  );
}

export type RateRow = { zone: string; time: string; cost: string; free?: boolean };

/** Tabla de plazos y costos: tabla en escritorio, tarjetas en móvil (ContenidoMovil) */
export function RatesTable({ rows }: { rows: RateRow[] }) {
  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Zona</th>
              <th scope="col">Plazo</th>
              <th scope="col">Costo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.zone}>
                <th scope="row">{row.zone}</th>
                <td>{row.time}</td>
                <td className={row.free ? styles.free : undefined}>{row.cost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className={styles.cards}>
        {rows.map((row) => (
          <div key={row.zone} className={styles.card}>
            <dt className={styles.cardZone}>{row.zone}</dt>
            <dd className={styles.cardDetail}>
              <span>{row.time}</span>
              <span className={row.free ? styles.free : styles.cardCost}>{row.cost}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
