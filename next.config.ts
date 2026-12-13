import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La base local de la demo (PGlite) y el cliente de Postgres corren solo en el servidor.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  // Archivos que el servidor lee en tiempo de ejecución (esquema, datos de ejemplo, tipografías).
  outputFileTracingIncludes: {
    "/**": ["./supabase/**/*.sql", "./assets/**/*"],
  },
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
};

export default nextConfig;
