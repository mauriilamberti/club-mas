import Link from "next/link";
import { enviarProyecto } from "@/app/acciones";
import { Formulario } from "@/components/formularios";
import { CamposProyecto } from "@/components/panel";
import { etapaTexto } from "@/components/piezas";
import { clubPorId, esVisible } from "@/lib/datos";
import { DIAS_ANTES_DE_COMPETIR, esDeportista } from "@/lib/config";
import { contextoPanel } from "../comun";

const ESTADOS = {
  borrador: "Devuelto por Club + para corregir",
  en_revision: "En revisión de Club +",
  publicado: "Publicado",
  pausado: "En pausa por Club +",
  cancelado: "Cancelado",
  finalizado: "Terminado",
};

export default async function Proyecto({ searchParams }: { searchParams: Promise<{ enviado?: string }> }) {
  const { proyectos, miembro } = await contextoPanel();
  const entidad = await clubPorId(miembro.clubId);
  const deportista = entidad ? esDeportista(entidad.tipo) : false;
  const enviado = (await searchParams).enviado;

  return (
    <>
      {enviado && (
        <p className="nota fuerte">
          Enviado. Club + revisa el presupuesto, diseña el dibujo del proyecto y lo publica. Te avisamos por correo.
        </p>
      )}
      {proyectos.length > 0 && (
        <section>
          <h2 className="rotulo" style={{ marginBottom: 4 }}>Proyectos del club</h2>
          <div style={{ borderTop: "2px solid var(--marino)" }}>
            {proyectos.map((p) => (
              <div key={p.id} className="fila">
                <span>
                  <b style={{ fontWeight: 600 }}>{p.titulo}</b>
                  <span className="chico" style={{ display: "block" }}>
                    {ESTADOS[p.estado]}
                    {p.estado === "publicado" ? ` · ${etapaTexto(p)} · ${p.pct}%` : ""}
                  </span>
                  {p.observaciones && p.estado !== "publicado" && p.estado !== "finalizado" && (
                    <span className="chico fuerte" style={{ display: "block" }}>Club + dice: {p.observaciones}</span>
                  )}
                </span>
                <span style={{ display: "flex", gap: 14, flexShrink: 0 }}>
                  <Link href={`/panel/proyecto/${p.id}`} className="enlace">Detalle, imágenes y cotizaciones</Link>
                  {esVisible(p.estado) && <Link href={`/proyectos/${p.slug}`} className="enlace">Ver</Link>}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <h1 className="titulo">Nuevo proyecto<span className="punto">.</span></h1>
      <Formulario accion={enviarProyecto} enviar="Enviar a revisión de Club +">
        {deportista && (
          <div className="bloque" style={{ paddingTop: 12 }}>
            <h2 className="subtitulo">Para qué competencia es</h2>
            <label className="campo">Competencia<input type="text" name="competencia" maxLength={100} required placeholder="Campeonato Argentino de..." /></label>
            <div className="dos">
              <label className="campo">Fecha<input type="date" name="competencia_fecha" required /></label>
              <label className="campo">Lugar<input type="text" name="competencia_lugar" maxLength={80} placeholder="Ciudad y provincia" /></label>
            </div>
            <p className="chico">
              La etapa cierra {DIAS_ANTES_DE_COMPETIR} días antes de la competencia, para que llegues a comprar. Si no se hace o no viajás, lo
              recaudado pasa a tu próxima competencia.
            </p>
          </div>
        )}
        <CamposProyecto />
      </Formulario>
      <p className="chico">
        Club + revisa el presupuesto, diseña el dibujo del proyecto y lo publica. La cotización se pide por correo
        durante la revisión.
      </p>
    </>
  );
}
