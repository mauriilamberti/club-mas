import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { aportePorId, proyectoPorSlug } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { Barra } from "@/components/avance";

export const metadata = { title: "Recibimos tu comprobante", robots: { index: false } };

export default async function Pendiente({ params }: { params: Promise<{ id: string }> }) {
  const aporte = await aportePorId((await params).id);
  if (!aporte) notFound();
  if (aporte.estado === "confirmado") redirect(`/aportes/${aporte.id}/gracias`);
  if (aporte.estado === "iniciado") redirect(`/aportes/${aporte.id}/transferencia`);
  const p = (await proyectoPorSlug(aporte.proyectoSlug))!;
  const rechazado = aporte.estado === "rechazado";

  return (
    <div className="angosta columna cuerpo entra" style={{ paddingTop: 40 }}>
      <div>
        <h1 className="titulo">{rechazado ? "El club no encontró tu transferencia" : "Recibimos tu comprobante"}</h1>
        <p className="parrafo" style={{ marginTop: 8 }}>
          {rechazado
            ? `El club revisó su cuenta y no vio la transferencia de ${pesos(aporte.monto)}. Si la hiciste, escribile al club con el comprobante.`
            : `Tu aporte de ${pesos(aporte.monto)} a ${aporte.proyectoTitulo} queda pendiente hasta que el club lo confirme. Te avisamos por correo y ahí te llega la constancia.`}
        </p>
      </div>
      <div className="bloque">
        <div className="fila-gigante" style={{ alignItems: "baseline" }}>
          <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: -1 }}>{p.pct}%</span>
          <span className="etiqueta">Tu aporte: {rechazado ? "no confirmado" : "pendiente"}</span>
        </div>
        <Barra pct={p.pct} clase="alta" />
        <p className="chico">
          <b className="fuerte">{pesos(p.recaudado)}</b> de {pesos(p.meta)} confirmados
        </p>
      </div>
      <Link href={`/proyectos/${p.slug}`} className="boton secundario ancho">Ver el proyecto</Link>
    </div>
  );
}
