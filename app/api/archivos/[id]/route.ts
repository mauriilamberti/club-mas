import { archivoPorId, clubDeArchivo, esUuid } from "@/lib/datos";
import { tipoReal } from "@/lib/archivos";
import { miembroActual } from "@/lib/sesion";

/**
 * Sirve un archivo subido. Las fotos son públicas; comprobantes y facturas, solo para el club dueño y Club +.
 * Nunca se ejecuta nada: el tipo sale del contenido real, los PDF bajan como descarga y la respuesta va aislada.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!esUuid(id)) return new Response("No encontrado", { status: 404 });
  const archivo = await archivoPorId(id);
  if (!archivo) return new Response("No encontrado", { status: 404 });

  if (!archivo.publico) {
    const m = await miembroActual();
    const permitido = m && (m.rol === "admin" || m.clubId === (await clubDeArchivo(id)));
    if (!permitido) return new Response("No encontrado", { status: 404 });
  }
  const contenido = Buffer.from(archivo.contenido);
  // Lo que se guardó antes de la revisión de contenido se vuelve a mirar acá.
  // Los escudos de ejemplo son dibujos SVG que cargó el propio sitio: se muestran como imagen (ahí no corre código).
  // Subir un SVG nuevo no está permitido.
  const svgPropio = archivo.publico && archivo.tipo === "image/svg+xml" && tipoReal(contenido) === null;
  const tipo = svgPropio ? "image/svg+xml" : tipoReal(contenido);
  const esImagen = tipo !== null && tipo !== "application/pdf";
  const nombre = (tipo ? archivo.nombre : "archivo.bin").replace(/[^\w.\-]/g, "_");
  return new Response(contenido, {
    headers: {
      "Content-Type": tipo ?? "application/octet-stream",
      "Content-Disposition": `${esImagen ? "inline" : "attachment"}; filename="${nombre}"`,
      "Cache-Control": archivo.publico ? "public, max-age=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Robots-Tag": "noindex",
    },
  });
}
