"use client";

import { ErrorContent } from "@/components/layout/error-content";

// Tienda (incluye la cuenta): el header, el footer y el drawer siguen visibles (error.tsx no envuelve el layout de su mismo segmento)
export default function StoreError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorContent error={error} retry={retry} context="store" />;
}
