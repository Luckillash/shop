"use client";

import { ErrorContent } from "@/components/layout/error-content";

// Administración: el header de administración sigue visible (error.tsx no envuelve el layout de su mismo segmento)
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorContent error={error} retry={retry} context="admin" />;
}
