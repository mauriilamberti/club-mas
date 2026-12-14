import Link from "next/link";
import { enviarProyecto } from "@/app/acciones";
import { Formulario } from "@/components/formularios";
import { CamposProyecto } from "@/components/panel";
import { etapaTexto } from "@/components/piezas";
import { esVisible } from "@/lib/datos";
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
  const { proyectos } = await contextoPanel();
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
                {esVisible(p.estado) && (
                  <Link href={`/proyectos/${p.slug}`} className="enlace">Ver</Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <h1 className="titulo">Nuevo proyecto<span className="punto">.</span></h1>
      <Formulario accion={enviarProyecto} enviar="Enviar a revisión de Club +">
        <CamposProyecto />
      </Formulario>
      <p className="chico">
        Club + revisa el presupuesto, diseña el dibujo del proyecto y lo publica. La cotización se pide por correo
        durante la revisión.
      </p>
    </>
  );
}
