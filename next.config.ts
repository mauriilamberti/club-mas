import type { NextConfig } from "next";

// Qué puede cargar el navegador: solo cosas del propio sitio. Next necesita guiones y estilos en línea.
// Los formularios pueden terminar en Mercado Pago, que es adonde se va a pagar.
const desarrollo = process.env.NODE_ENV !== "production";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${desarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${desarrollo ? " ws:" : ""}`,
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self' https://*.mercadopago.com.ar https://*.mercadopago.com",
].join("; ");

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
          { key: "Content-Security-Policy", value: CSP },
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
