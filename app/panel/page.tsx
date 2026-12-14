import Link from "next/link";
import { aportesDeProyectoActivo } from "@/lib/datos";
import { COMISION, comisionDe } from "@/lib/config";
import { fechaLarga, pesos } from "@/lib/formato";
import { Barra, Porcentaje } from "@/components/avance";
import { Actualizar } from "@/components/panel";
import { Frase, etapaTexto } from "@/components/piezas";
import { contextoPanel } from "./comun";

export default async function Resumen() {
  const { activo: p, proyectos } = await contextoPanel();
  if (!p) {
    const enRevision = proyectos.some((x) => x.estado === "en_revision");
    return (
      <>
        <h1 className="titulo">{enRevision ? "Tu proyecto está en revisión" : "Todavía no hay un proyecto publicado"}<span className="punto">.</span></h1>
        <p className="parrafo">
          {enRevision
            ? "Club + está revisando el presupuesto y diseñando el dibujo. Te avisamos por correo cuando se publique."
            : "Cargá el proyecto del club y lo mandás a revisión de Club +."}
        </p>
        <Link href="/panel/proyecto" className="boton">Ir a Proyecto</Link>
      </>
    );
  }
  const pendientes = await aportesDeProyectoActivo(p, "pendiente");
  const aportado = p.recaudado; // incluye el sobrante de la etapa anterior, si hubo

  return (
    <>
      <Actualizar />
      <div className="dos-col">
      <div className="columna">
      <div>
        <p className="chico">{p.titulo} · {etapaTexto(p)}</p>
        <h1 className="frase frase-m" style={{ marginTop: 6, fontSize: 30 }}>
          <Frase p={p} />
        </h1>
      </div>
      <div className="fila-gigante">
        <Porcentaje pct={p.pct} />
        <span className="chico" style={{ textAlign: "right" }}>
          {p.etapaEstado === "en_curso" && p.fechaLimite ? `${p.vencida ? "Venció" : "Vence"} el ${fechaLarga(p.fechaLimite)}` : "Lista para rendir"}
        </span>
      </div>
      <Barra pct={p.pct} clase="alta" />
      </div>
      <div className="columna">
      <div style={{ borderTop: "2px solid var(--marino)" }}>
        <div className="fila"><span className="gris">Recaudado confirmado</span><b>{pesos(aportado)}</b></div>
        <div className="fila"><span className="gris">Meta de la etapa</span><b>{pesos(p.meta)}</b></div>
        <div className="fila"><span className="gris">Aportes</span><b>{p.aportes}</b></div>
        <div className="fila"><span className="gris">Comisión de Club + ({Math.round(COMISION * 100)}%)</span><b>{pesos(comisionDe(aportado, p.arrastre))}</b></div>
      </div>
      {pendientes.length > 0 && (
        <Link href="/panel/aportes" className="nota" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span>
            <span className="nombre fuerte" style={{ display: "block", fontSize: 16 }}>
              {pendientes.length} {pendientes.length === 1 ? "aporte por confirmar" : "aportes por confirmar"}
            </span>
            <span className="chico">Transferencias que esperan tu confirmación</span>
          </span>
          <span className="azul" style={{ fontWeight: 600 }}>Revisar</span>
        </Link>
      )}
      {(p.etapaEstado === "completa" || p.vencida) && (
        <Link href="/panel/rendir" className="nota fuerte">La etapa está lista para rendir. Cargar la rendición</Link>
      )}
      <Link href="/panel/compartir" className="boton">
        Compartir el proyecto <span className="mas" aria-hidden="true">+</span>
      </Link>
      <Link href={`/proyectos/${p.slug}`} className="boton-texto" style={{ textAlign: "center" }}>Ver cómo lo ve la gente</Link>
      <p className="chico">Esta pantalla se actualiza sola cada 10 segundos.</p>
      </div>
      </div>
    </>
  );
}
