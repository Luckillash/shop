/**
 * Digest de un error que llega a error.tsx. Next lo agrega a los errores de los Server Components
 * (en producción el mensaje es genérico y el digest es lo único que une la pantalla con el log).
 * Un error lanzado en el cliente puede no ser un Error, o no traer digest.
 */
export function errorDigest(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("digest" in error)) return null;
  const { digest } = error as { digest: unknown };
  return typeof digest === "string" && digest.trim() !== "" ? digest.trim() : null;
}
