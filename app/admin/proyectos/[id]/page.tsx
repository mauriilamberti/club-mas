import Link from "next/link";
import { notFound } from "next/navigation";
import { adminCambiarCompetencia, adminEditarProyecto, adminEstadoProyecto, adminExtenderPlazo } from "@/app/acciones-control";
import { esVisible, etapasDeProyecto, imagenesDeProyecto, proyectoPorId } from "@/lib/datos";
import { EditorDetalle } from "@/components/editores";
import { Cotizaciones } from "@/components/tramites";
import { fechaLarga, pesos } from "@/lib/formato";
import { Formulario } from "@/components/formularios";
import { esDeportista, ESTADOS_PROYECTO } from "@/lib/config";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> };

const ESTADOS_ETAPA = { pendiente: "Sin abrir", en_curso: "En curso", completa: "Completa, falta rendir", rendida: "Rendida" };

export default async function ProyectoAdmin({ params, searchParams }: Props) {
  const p = await proyectoPorId(Number((await params).id) || 0);
  if (!p) notFound();
  const [etapas, imagenes, { ok }] = await Promise.all([etapasDeProyecto(p.id), imagenesDeProyecto(p.id), searchParams]);
  const pendientes = etapas.filter((e) => e.estado === "pendiente");
  const enCurso = p.etapaEstado === "en_curso" && (p.estado === "publicado" || p.estado === "pausado");

  return (
    <>
      {ok && <p className="nota fuerte">Listo: el cambio quedó guardado y anotado en el historial.</p>}
      <section className="columna">
        <div>
          <p className="chico"><Link href="/admin/proyectos" className="enlace">Proyectos</Link> · {p.clubNombre}</p>
          <h1 className="titulo" style={{ marginTop: 6 }}>{p.titulo}<span className="punto">.</span></h1>
          <p className="parrafo" style={{ marginTop: 6 }}>
            {ESTADOS_PROYECTO[p.estado]}
            {p.observaciones && p.estado !== "publicado" ? `: ${p.observaciones}` : ""}
            {esVisible(p.estado) && <> · <Link href={`/proyectos/${p.slug}`} className="enlace">Ver la página</Link></>}
          </p>
        </div>
        <div style={{ borderTop: "2px solid var(--marino)" }}>
          {etapas.map((e) => (
            <div key={e.id} className="fila">
              <span>
                Etapa {e.numero} · {e.titulo}
                <span className="chico" style={{ display: "block" }}>
                  {ESTADOS_ETAPA[e.estado]}
                  {e.estado === "en_curso" && e.fechaLimite ? ` · hasta el ${fechaLarga(e.fechaLimite)}` : ""}
                </span>
              </span>
              <span className="gris">{e.estado === "pendiente" ? "meta" : `${pesos(e.recaudado)} de`} <b className="fuerte">{pesos(e.meta)}</b></span>
            </div>
          ))}
        </div>
      </section>

      <section className="columna">
        <h2 className="titulo">Editar<span className="punto">.</span></h2>
        <p className="parrafo">
          Se pueden corregir los textos y las etapas que todavía no abrieron. La meta de una etapa abierta no cambia,
          porque es lo que vio la gente al aportar.
        </p>
        <Formulario accion={adminEditarProyecto} enviar="Guardar cambios">
          <input type="hidden" name="id" value={p.id} />
          <label className="campo">Nombre del proyecto<input type="text" name="titulo" required maxLength={80} defaultValue={p.titulo} /></label>
          <label className="campo">
            La plata es para...
            <input type="text" name="necesidad" required maxLength={50} defaultValue={p.necesidad} />
            <span className="ayuda">Completa la frase del sitio: Faltan $X para {p.necesidad}.</span>
          </label>
          <label className="campo">Descripción<textarea name="descripcion" rows={4} maxLength={600} defaultValue={p.descripcion} /></label>
          {pendientes.map((e) => (
            <div key={e.id} className="dos">
              <input type="hidden" name="etapa_id" value={e.id} />
              <label className="campo">Etapa {e.numero}: qué se compra<input type="text" name="etapa_titulo" required maxLength={60} defaultValue={e.titulo} /></label>
              <label className="campo">Presupuesto<input type="text" inputMode="numeric" name="etapa_presupuesto" required defaultValue={e.presupuesto} /></label>
            </div>
          ))}
        </Formulario>
      </section>

      <section className="columna">
        <h2 className="titulo">Detalle e imágenes<span className="punto">.</span></h2>
        <p className="parrafo">El proyecto contado completo, con planos y fotos. El club también lo carga desde su panel.</p>
        <EditorDetalle p={p} imagenes={imagenes} />
        <Cotizaciones proyectoId={p.id} etapas={etapas} />
      </section>

      {enCurso && (
        <section className="columna">
          <h2 className="titulo">Plazo<span className="punto">.</span></h2>
          {p.etapaExtendida ? (
            <p className="parrafo">Esta etapa ya se extendió una vez. Vence el {fechaLarga(p.fechaLimite)}.</p>
          ) : (
            <>
              <p className="parrafo">
                La etapa {p.etapaNumero} vence el {fechaLarga(p.fechaLimite)} y lleva {p.pct}%. Se puede extender una
                sola vez, hasta 15 días, y solo si ya lleva al menos el 70% de la meta.
              </p>
              {p.pct < 70 && <p className="chico">Todavía no llega al 70%, así que no se puede extender.</p>}
              <Formulario accion={adminExtenderPlazo} enviar="Extender el plazo" secundario>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="titulo" value={p.titulo} />
                <label className="campo">Días que se suman<input type="number" name="dias" min={1} max={15} defaultValue={15} required /></label>
              </Formulario>
            </>
          )}
        </section>
      )}

      {esDeportista(p.clubTipo) && p.estado !== "finalizado" && (
        <section className="columna">
          <h2 className="titulo">Competencia<span className="punto">.</span></h2>
          <p className="parrafo">
            {p.competencia
              ? `La plata es para ${p.competencia}${p.competenciaLugar ? `, en ${p.competenciaLugar}` : ""}${p.competenciaFecha ? `, el ${fechaLarga(p.competenciaFecha)}` : ""}.`
              : "Este proyecto no tiene una competencia cargada."}{" "}
            Si el torneo no se hace o el deportista no viaja, lo recaudado pasa a su próxima competencia: cargala acá.
            Se publica en la página del proyecto y se avisa por correo a quienes aportaron.
          </p>
          <Formulario accion={adminCambiarCompetencia} enviar="Pasar a esta competencia" secundario>
            <input type="hidden" name="id" value={p.id} />
            <label className="campo">Próxima competencia<input type="text" name="competencia" maxLength={100} required /></label>
            <div className="dos">
              <label className="campo">Fecha<input type="date" name="fecha" required /></label>
              <label className="campo">Lugar<input type="text" name="lugar" maxLength={80} /></label>
            </div>
            <label className="campo">
              Qué pasó
              <textarea name="nota" rows={2} maxLength={300} required placeholder="El torneo se suspendió por lluvia y no se reprograma." />
            </label>
          </Formulario>
        </section>
      )}

      {(p.estado === "publicado" || p.estado === "pausado") && (
        <section className="columna">
          <h2 className="titulo">Estado<span className="punto">.</span></h2>
          {p.estado === "pausado" ? (
            <Formulario accion={adminEstadoProyecto} enviar="Reanudar el proyecto">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="titulo" value={p.titulo} />
              <input type="hidden" name="a" value="publicado" />
              <p className="parrafo">Está en pausa: se ve con un cartel y no recibe aportes. El plazo siguió corriendo.</p>
            </Formulario>
          ) : (
            <Formulario accion={adminEstadoProyecto} enviar="Poner en pausa" secundario>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="titulo" value={p.titulo} />
              <input type="hidden" name="a" value="pausado" />
              <label className="campo">
                Pausar: motivo
                <input type="text" name="motivo" maxLength={300} required placeholder="Estamos revisando un dato del presupuesto." />
                <span className="ayuda">En pausa no recibe aportes. El motivo se muestra en la página y le llega al club.</span>
              </label>
            </Formulario>
          )}
          <details>
            <summary className="boton-texto">Cancelar el proyecto</summary>
            <div style={{ marginTop: 14 }}>
              <Formulario accion={adminEstadoProyecto} enviar="Cancelar definitivamente" secundario>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="titulo" value={p.titulo} />
                <input type="hidden" name="a" value="cancelado" />
                <label className="campo">
                  Motivo
                  <input type="text" name="motivo" maxLength={300} required />
                  <span className="ayuda">
                    No se puede deshacer. Deja de recibir aportes, el motivo queda a la vista y el club rinde lo que
                    se juntó hasta hoy.
                  </span>
                </label>
              </Formulario>
            </div>
          </details>
        </section>
      )}
    </>
  );
}
