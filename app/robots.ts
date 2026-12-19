import type { MetadataRoute } from "next";
import { MODO_DEMO, urlBase } from "@/lib/config";

/**
 * Qué pueden leer los buscadores. Mientras el sitio es una demo con datos de ejemplo no se indexa nada;
 * al salir del modo demo se abre lo público y quedan afuera los paneles y las páginas de cada aporte.
 */
export default function robots(): MetadataRoute.Robots {
  if (MODO_DEMO) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/panel", "/api/", "/aportes/", "/pago-simulado/", "/activar", "/recuperar", "/baja", "/socios/credencial", "/socios/entrar"],
    },
    sitemap: `${urlBase()}/sitemap.xml`,
  };
}
