import { archivoPorId, clubDeArchivo, esUuid } from "@/lib/datos";
import { miembroActual } from "@/lib/sesion";

/** Sirve un archivo subido. Las fotos son públicas; comprobantes y facturas, solo para el club dueño y Club +. */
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
  return new Response(Buffer.from(archivo.contenido), {
    headers: {
      "Content-Type": archivo.tipo,
      "Content-Disposition": `inline; filename="${encodeURIComponent(archivo.nombre)}"`,
      "Cache-Control": archivo.publico ? "public, max-age=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
