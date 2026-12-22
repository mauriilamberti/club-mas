import { CompartirHistorias } from "@/components/compartir";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { aportePorId, confirmarAporte, proyectoPorSlug } from "@/lib/datos";
import { urlBase } from "@/lib/config";
import { pesos } from "@/lib/formato";
import { consultarPago, mercadoPagoActivo } from "@/lib/mercadopago";
import { Barra } from "@/components/avance";
import { Tilde, fraseTexto } from "@/components/piezas";

export const metadata = { title: "Gracias", robots: { index: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ payment_id?: string; fallo?: string }> };

export default async function Gracias({ params, searchParams }: Props) {
  let aporte = await aportePorId((await params).id);
  if (!aporte) notFound();
  const consulta = await searchParams;

  // Vuelta desde Mercado Pago: se verifica el pago contra su API, no contra la dirección.
  if (aporte.estado !== "confirmado" && aporte.medio === "mercadopago" && consulta.payment_id && mercadoPagoActivo()) {
    const pago = await consultarPago(consulta.payment_id, aporte.clubId);
    if (pago?.aprobado && pago.aporteId === aporte.id && pago.monto >= aporte.monto) {
      await confirmarAporte(aporte.id, { mpPagoId: pago.id, comisionCobrada: pago.comision });
      aporte = (await aportePorId(aporte.id))!;
    }
  }
  if (aporte.estado === "pendiente" || aporte.estado === "rechazado") redirect(`/aportes/${aporte.id}/pendiente`);

  const p = (await proyectoPorSlug(aporte.proyectoSlug))!;

  if (aporte.estado !== "confirmado") {
    return (
      <div className="angosta columna cuerpo entra" style={{ paddingTop: 40 }}>
        <h1 className="titulo">{consulta.fallo ? "El pago no se completó" : "Estamos esperando la confirmación del pago"}</h1>
        <p className="parrafo">
          {consulta.fallo
            ? "No se cobró nada. Podés intentar de nuevo o elegir transferencia."
            : "Mercado Pago todavía no nos confirmó el pago. Si ya pagaste, en unos minutos te llega la constancia por correo."}
        </p>
        <Link href={`/proyectos/${p.slug}/aportar?monto=${aporte.monto}`} className="boton ancho">Intentar de nuevo</Link>
        <Link href={`/proyectos/${p.slug}`} className="boton secundario ancho">Ver el proyecto</Link>
      </div>
    );
  }

  // La etapa que muestra el proyecto puede ser otra si este aporte la completó hace tiempo.
  const mismaEtapa = p.etapaId === aporte.etapaId;
  const antes = Math.max(0, Math.floor(((p.recaudado - aporte.monto) / p.meta) * 100));
  const enlace = `${urlBase()}/proyectos/${p.slug}`;

  return (
    <div className="angosta columna cuerpo entra" style={{ paddingTop: 40 }}>
      <div className="tilde">
        <Tilde color="#fff" lado={32} />
      </div>
      <div>
        <h1 className="titulo">Gracias. Tu aporte ya suma.</h1>
        <p className="parrafo" style={{ marginTop: 8 }}>
          Aportaste {pesos(aporte.monto)} a {p.titulo}. Te mandamos la constancia por correo y te avisamos cuando el
          club rinda la etapa.
        </p>
      </div>
      <div className="bloque">
        <div className="fila-gigante" style={{ alignItems: "baseline" }}>
          <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: -1 }}>{p.pct}%</span>
          {mismaEtapa && antes < p.pct && <span className="chico">antes {antes}%</span>}
        </div>
        <Barra pct={p.pct} clase="alta" />
        <p className="chico">
          <b className="fuerte">{pesos(p.recaudado)}</b> de {pesos(p.meta)}
        </p>
      </div>
      <CompartirHistorias
        imagen={`/api/compartir/${p.slug}?formato=historia&momento=aporte`}
        enlace={enlace}
        mensaje={`Acabo de aportar a "${p.titulo}" de ${p.clubNombre}. ${fraseTexto(p)} Sumate:`}
        archivo={`club-mas-${p.slug}.png`}
      />
      <Link href={`/proyectos/${p.slug}`} className="boton secundario ancho">Ver el proyecto</Link>
      {aporte.aportante === "persona" && (
        <div className="bloque azul-b">
          <p className="subtitulo">Ya sos parte de Club + Socios.</p>
          <p className="parrafo">
            Por haber aportado tenés tu credencial y beneficios de los clubes y comercios que acompañan. Entrás con el
            correo que acabás de dejar.
          </p>
          <Link href="/socios" className="boton secundario ancho">Conocer Club + Socios</Link>
        </div>
      )}
    </div>
  );
}
