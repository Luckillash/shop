"use client";

import { useEffect, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import catalog from "@/components/catalog/catalog.module.css";
import styles from "@/components/catalog/empty-state.module.css";
import { STORE } from "@/lib/store";
import { errorDigest } from "@/lib/errors";

export type ErrorContext = "store" | "checkout" | "admin";

type ErrorContentProps = {
  error: unknown;
  retry: () => void;
  context?: ErrorContext;
};

// Textos sin artboard (propuesta, ver textos-propuestos.md § error.tsx). El de checkout tranquiliza
// sobre el cobro: evita que el cliente pague dos veces el mismo pedido.
const COPY: Record<ErrorContext, { title: string; lead: string; home: { href: string; label: string } }> = {
  store: {
    title: "No pudimos cargar esta página",
    lead: "Fue un problema nuestro, no de tu conexión. Intenta de nuevo en unos segundos.",
    home: { href: "/", label: "Volver al inicio" },
  },
  checkout: {
    title: "No pudimos cargar esta página",
    lead: "Fue un problema nuestro. Si ya pagaste, no vuelvas a pagar: revisa el correo de confirmación o escríbenos.",
    home: { href: "/carro", label: "Volver al carro" },
  },
  admin: {
    title: "No pudimos cargar esta vista",
    lead: "Intenta de nuevo. Si se repite, revisa los logs de Vercel con el código del error.",
    home: { href: "/admin", label: "Volver a pedidos" },
  },
};

// Pantalla común de error.tsx: Notice danger (role="alert") con la acción principal Intentar de nuevo.
export function ErrorContent({ error, retry, context = "store" }: ErrorContentProps) {
  const [pending, startTransition] = useTransition();
  const digest = errorDigest(error);
  const copy = COPY[context];

  useEffect(() => {
    // En producción el mensaje de un error del servidor es genérico: el digest lo une con el log
    console.error(error);
  }, [error]);

  return (
    <main className={catalog.main}>
      <section className={styles.state}>
        <h1 className={catalog.title}>{copy.title}</h1>
        <Notice tone="danger">
          <p>{copy.lead}</p>
          {context !== "admin" && (
            <p>
              Si sigue pasando, escríbenos a{" "}
              <a href={`mailto:${STORE.contactEmail}`}>{STORE.contactEmail}</a>
              {digest && " con el código de abajo"}.
            </p>
          )}
        </Notice>
        {digest && <p className={styles.code}>Código {digest}</p>}
        <Button loading={pending} onClick={() => startTransition(retry)}>
          {pending ? "Intentando" : "Intentar de nuevo"}
        </Button>
        <Button href={copy.home.href} variant="ghost">
          {copy.home.label}
        </Button>
      </section>
    </main>
  );
}
