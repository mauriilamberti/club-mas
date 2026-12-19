import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La base local de la demo (PGlite) y el cliente de Postgres corren solo en el servidor.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  // Archivos que el servidor lee en tiempo de ejecución (esquema, datos de ejemplo, tipografías).
  outputFileTracingIncludes: {
    "/**": ["./supabase/**/*.sql", "./assets/**/*"],
  },
  // No hace falta contarle a nadie con qué está hecho el sitio.
  poweredByHeader: false,
  // Cabeceras de seguridad para todo el sitio.
  async headers() {
    return [
      {
        source: "/:ruta*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
};

export default nextConfig;
