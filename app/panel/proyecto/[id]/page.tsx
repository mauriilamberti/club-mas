import Link from "next/link";
import { notFound } from "next/navigation";
import { EditorDetalle } from "@/components/editores";
import { esVisible, etapasDeProyecto, imagenesDeProyecto, proyectoPorId } from "@/lib/datos";
import { Cotizaciones } from "@/components/tramites";
import { exigirClub } from "@/lib/sesion";

const AVISOS: Record<string, string> = {
  detalle: "Guardado. Ya se ve en la página del proyecto.",
  imagen: "Listo: la imagen quedó cargada.",
  quitada: "La imagen se quitó.",
  cotizacion: "Listo: la cotización quedó cargada. La ve el equipo de Club +.",
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> };

/** El club cuenta el proyecto en detalle y sube planos y fotos. */
export default async function DetalleProyecto({ params, searchParams }: Props) {
  const m = await exigirClub();
  const p = await proyectoPorId(Number((await params).id) || 0);
  if (!p || p.clubId !== m.clubId) notFound();
  const [imagenes, etapas] = await Promise.all([imagenesDeProyecto(p.id), etapasDeProyecto(p.id)]);
  const aviso = AVISOS[(await searchParams).ok ?? ""];

  return (
    <>
      <div>
        <p className="chico"><Link href="/panel/proyecto" className="enlace">Proyectos</Link> · {p.titulo}</p>
        <h1 className="titulo" style={{ marginTop: 6 }}>Detalle e imágenes<span className="punto">.</span></h1>
        <p className="parrafo" style={{ marginTop: 6 }}>
          Arriba de la página va lo corto. Acá contás el proyecto completo para quien quiera saber más.{" "}
          {esVisible(p.estado) && <Link href={`/proyectos/${p.slug}#detalle`} className="enlace">Ver cómo queda</Link>}
        </p>
      </div>
      {aviso && <p className="nota fuerte">{aviso}</p>}
      <EditorDetalle p={p} imagenes={imagenes} />
      <Cotizaciones proyectoId={p.id} etapas={etapas} />
    </>
  );
}
