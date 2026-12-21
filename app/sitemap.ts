import type { MetadataRoute } from "next";
import { urlBase } from "@/lib/config";
import { esVisible, ligas, proyectosPublicados } from "@/lib/datos";

// Se arma en cada pedido, con los proyectos de ese momento; nunca al compilar.
export const dynamic = "force-dynamic";

/** Páginas públicas para los buscadores: las fijas, los proyectos visibles, sus entidades y las ligas. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = urlBase();
  const proyectos = (await proyectosPublicados()).filter((p) => esVisible(p.estado));
  const entidades = [...new Set(proyectos.map((p) => p.clubSlug))];
  return [
    ...["", "/como-funciona", "/preguntas", "/socios", "/servicios", "/terminos", "/privacidad"].map((ruta) => ({ url: `${base}${ruta}` })),
    ...proyectos.map((p) => ({ url: `${base}/proyectos/${p.slug}` })),
    ...entidades.map((slug) => ({ url: `${base}/clubes/${slug}` })),
    ...(await ligas()).map((l) => ({ url: `${base}/ligas/${l.slug}` })),
  ];
}
