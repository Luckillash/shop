"use client";

import { ErrorContent } from "@/components/layout/error-content";

// Checkout y resultado del pago: el header reducido sigue visible (error.tsx no envuelve el layout de su mismo segmento)
export default function CheckoutError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorContent error={error} retry={retry} context="checkout" />;
}
