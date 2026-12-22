import { notFound, redirect } from "next/navigation";
import { pagoSimulado } from "@/app/acciones";
import { aportePorId } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { modoDePago } from "@/lib/mercadopago";

export const metadata = { title: "Pago simulado", robots: { index: false } };

/** Reemplaza a Mercado Pago mientras no hay credenciales cargadas. */
export default async function PagoSimulado({ params }: { params: Promise<{ id: string }> }) {
  const aporte = await aportePorId((await params).id);
  if (!aporte || aporte.medio !== "mercadopago") notFound();
  if ((await modoDePago(aporte.clubId)) !== "simulado") notFound();
  if (aporte.estado === "confirmado") redirect(`/aportes/${aporte.id}/gracias`);

  return (
    <div className="angosta columna cuerpo entra">
      <p className="nota">
        <b>Pago simulado.</b> Acá, en el sitio real, se abre Mercado Pago. En la demo elegís qué pasa con el pago y no
        se cobra nada.
      </p>
      <div className="bloque">
        <p className="chico">Vas a pagar</p>
        <p className="gigante" style={{ fontSize: 64, letterSpacing: -3, lineHeight: 1 }}>{pesos(aporte.monto)}</p>
        <p className="parrafo">Aporte a {aporte.proyectoTitulo} · {aporte.clubNombre}</p>
        <div className="fila"><span className="gris">Paga</span><span>{aporte.nombre} {aporte.apellido}</span></div>
        <div className="fila"><span className="gris">Correo</span><span>{aporte.email}</span></div>
      </div>
      <form action={pagoSimulado} className="columna" style={{ gap: 10 }}>
        <input type="hidden" name="id" value={aporte.id} />
        <button type="submit" name="resultado" value="aprobado" className="boton ancho">Pagar (pago aprobado)</button>
        <button type="submit" name="resultado" value="rechazado" className="boton secundario ancho">Cancelar el pago</button>
      </form>
    </div>
  );
}
