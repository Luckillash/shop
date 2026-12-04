import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // *Ayuda* (migas de las páginas de Ayuda) no tiene página propia: lleva a Preguntas frecuentes
  async redirects() {
    return [{ source: "/ayuda", destination: "/ayuda/preguntas-frecuentes", permanent: false }];
  },
};

export default nextConfig;
