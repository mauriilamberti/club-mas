import Link from "next/link";
import { accionAprobarRendicion, accionDevolver, accionDevolverRendicion, accionPublicar, accionReiniciar } from "@/app/acciones";
import { etapasDeProyecto, etapasPorVencer, proyectosEnRevision, rendicionesAtrasadas, rendicionesEnRevision, resumenPorClub, tablero } from "@/lib/datos";
import { COMISION, comisionDe, MODO_DEMO } from "@/lib/config";
import { usaBaseLocal } from "@/lib/db";
import { fechaLarga, pesos } from "@/lib/formato";
import { mercadoPagoActivo, repartoActivo } from "@/lib/mercadopago";
import { ESCENAS } from "@/components/escenas";
import { consultasNuevas } from "@/lib/servicios";
import { cambiosPendientes, clubesSinAcuerdo } from "@/lib/tramites";
import { Actualizar } from "@/components/panel";
import { Flecha, Tilde } from "@/components/piezas";

/** "1 proyecto" o "3 proyectos". Sin el número cuando el número ya se muestra aparte. */
function plural(n: number, uno: string, varios: string, conNumero = true) {
  const texto = n === 1 ? uno : varios;
  return conNumero ? `${n} ${texto}` : texto;
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ reiniciado?: string; falta?: string; bloqueo?: string }> }) {
  // Cada parte del tablero se pide por separado: si una falla, el resto se muestra igual.
  const fallas: string[] = [];
  const pedir = <T,>(nombre: string, promesa: Promise<T>, siFalla: T) =>
    promesa.catch((error) => {
      console.error(`Tablero: no cargó ${nombre}:`, error);
      fallas.push(nombre);
      return siFalla;
    });
  const [proyectos, rendiciones, clubes, t, porVencer, atrasadas, consultas, cambiosAlias, sinAcuerdo] = await Promise.all([
    pedir("los proyectos por revisar", proyectosEnRevision(), []),
    pedir("las rendiciones por revisar", rendicionesEnRevision(), []),
    pedir("el resumen por club", resumenPorClub(), []),
    pedir("las cifras", tablero(), {
      recaudado: 0, aportes: 0, proyectosActivos: 0, clubes: 0,
      proyectosPorRevisar: 0, rendicionesPorRevisar: 0, transferenciasPorConfirmar: 0, propuestasNuevas: 0,
    }),
    pedir("las etapas por vencer", etapasPorVencer(), []),
    pedir("las rendiciones atrasadas", rendicionesAtrasadas(), []),
    pedir("las consultas de Servicios", consultasNuevas(), 0),
    pedir("los cambios de alias", cambiosPendientes(), []),
    pedir("los acuerdos", clubesSinAcuerdo(), []),
  ]);
  const esperan = t.proyectosPorRevisar + t.rendicionesPorRevisar;
  const etapasPorProyecto = await Promise.all(proyectos.map((p) => pedir("las etapas de un proyecto", etapasDeProyecto(p.id), [])));
  const total = clubes.reduce((a, c) => a + c.recaudado, 0);
  const { reiniciado, falta, bloqueo } = await searchParams;

  // Lo que espera una acción del equipo, de lo más urgente a lo menos. Solo se muestra lo que tiene algo.
  const tareas = [
    { n: proyectos.length, href: "#proyectos", texto: plural(proyectos.length, "proyecto por revisar", "proyectos por revisar", false), ayuda: "Aprobar y publicar, o devolver al club.", urgente: true },
    { n: rendiciones.length, href: "#rendiciones", texto: plural(rendiciones.length, "rendición por revisar", "rendiciones por revisar", false), ayuda: "Al aprobar se abre la etapa siguiente.", urgente: true },
    { n: cambiosAlias.length, href: "#alias", texto: plural(cambiosAlias.length, "cambio de alias por aprobar", "cambios de alias por aprobar", false), ayuda: "La cuenta nueva no se muestra hasta que la apruebes.", urgente: true },
    { n: atrasadas.length, href: "#atrasadas", texto: plural(atrasadas.length, "rendición atrasada", "rendiciones atrasadas", false), ayuda: "Pasaron los 30 días para rendir.", urgente: false },
    { n: porVencer.length, href: "#por-vencer", texto: plural(porVencer.length, "etapa vence esta semana", "etapas vencen esta semana", false), ayuda: "Conviene avisarle al club para que la mueva.", urgente: false },
    { n: t.propuestasNuevas, href: "/admin/empresas", texto: plural(t.propuestasNuevas, "propuesta de empresa sin contactar", "propuestas de empresas sin contactar", false), ayuda: "Están en Empresas.", urgente: false },
    { n: consultas, href: "/admin/servicios", texto: plural(consultas, "consulta de Club + Servicios sin contactar", "consultas de Club + Servicios sin contactar", false), ayuda: "Están en Servicios.", urgente: false },
    { n: sinAcuerdo.length, href: "/admin/clubes", texto: plural(sinAcuerdo.length, "entidad con proyecto y sin acuerdo firmado", "entidades con proyecto y sin acuerdo firmado", false), ayuda: sinAcuerdo.map((c) => c.nombre).join(", "), urgente: false },
  ].filter((x) => x.n > 0);

  return (
    <>
      <Actualizar segundos={15} />
      {fallas.length > 0 && (
        <p className="error" role="alert">
          La base tardó en responder y no cargaron {fallas.join(", ")}. Lo que ves puede estar incompleto: esperá unos segundos, se actualiza solo.
        </p>
      )}
      {reiniciado && <p className="nota fuerte">Listo: los datos de ejemplo volvieron al punto de partida.</p>}
      {bloqueo && (
        <p className="error" role="alert">
          No se publicó. {bloqueo} Completalo en la ficha de la entidad, en Clubes, y volvé a publicar.
        </p>
      )}
      {falta && <p className="error" role="alert">Para pedir correcciones escribí qué tiene que corregir el club.</p>}

      <section className="columna">
        <h1 className="titulo">Tablero<span className="punto">.</span></h1>
        <div className="cifras">
          <div><b>{pesos(t.recaudado)}</b><span>recaudado en {t.aportes} aportes</span></div>
          <div><b>{pesos(Math.round(t.recaudado * COMISION))}</b><span>comisión de Club +</span></div>
          <div><b>{t.proyectosActivos}</b><span>proyectos activos en {t.clubes} clubes</span></div>
          <div className={esperan ? "atencion" : undefined}><b>{esperan}</b><span>esperan tu revisión</span></div>
        </div>
      </section>

      <section className="columna" style={{ gap: 12 }}>
        <h2 className="adm-h2">Para hacer</h2>
        {tareas.length === 0 && (
          <p className="adm-al-dia">
            <Tilde lado={18} /> Estás al día. No hay nada esperando al equipo.
          </p>
        )}
        {tareas.length > 0 && (
          <div className="tareas">
            {tareas.map((x) => {
              const dentro = (
                <>
                  <b className={x.urgente ? "tarea-n urgente" : "tarea-n"}>{x.n}</b>
                  <span className="tarea-texto">
                    {x.texto}
                    <span className="chico">{x.ayuda}</span>
                  </span>
                  <Flecha />
                </>
              );
              return x.href.startsWith("#") ? (
                <a key={x.href} href={x.href} className="tarea">{dentro}</a>
              ) : (
                <Link key={x.href} href={x.href} className="tarea">{dentro}</Link>
              );
            })}
          </div>
        )}
        {t.transferenciasPorConfirmar > 0 && (
          <p className="chico">
            Además, los clubes tienen <Link href="/admin/aportes?estado=pendiente" className="enlace">{plural(t.transferenciasPorConfirmar, "transferencia", "transferencias")} por confirmar</Link>. Eso lo resuelve cada club desde su panel.
          </p>
        )}
      </section>

      {proyectos.length > 0 && (
        <section className="columna adm-seccion-b" id="proyectos">
          <h2 className="adm-h2">Proyectos por revisar <span className="adm-cuenta">{proyectos.length}</span></h2>
          {proyectos.map((p, i) => (
            <div key={p.id} className="bloque azul-b">
              <p className="chico">
                {p.clubNombre}
                {sinAcuerdo.some((c) => c.id === p.clubId) && <> · <Link href={`/admin/clubes/${p.clubId}#acuerdo`} className="enlace">Falta cargar el acuerdo firmado</Link></>}
              </p>
              <p className="subtitulo">{p.titulo}</p>
              <p className="frase frase-m">Faltan <span className="azul">{pesos(etapasPorProyecto[i][0]?.meta ?? 0)}</span> para {p.necesidad}.</p>
              <p className="parrafo">{p.descripcion || "Sin descripción."}</p>
              <div>
                {etapasPorProyecto[i].map((e) => (
                  <div key={e.id} className="fila">
                    <span>
                      Etapa {e.numero} · {e.titulo}
                      <span className="chico" style={{ display: "block" }}>
                        {e.cotizacionId ? <a href={`/api/archivos/${e.cotizacionId}`} className="enlace" target="_blank" rel="noreferrer">Ver cotización</a> : "Sin cotización"}
                      </span>
                    </span>
                    <span className="gris">presupuesto {pesos(e.presupuesto)} · meta <b className="fuerte">{pesos(e.meta)}</b></span>
                  </div>
                ))}
              </div>
              <form className="acciones" style={{ alignItems: "flex-end" }}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="titulo" value={p.titulo} />
                <label className="campo" style={{ flexBasis: "100%" }}>
                  Observaciones para el club, si lo devolvés
                  <textarea name="observaciones" rows={2} maxLength={600} placeholder="Qué tiene que corregir. Le llega por correo y lo ve en su panel." />
                </label>
                <label className="campo">
                  Dibujo del proyecto
                  <select name="escena" defaultValue="generica">
                    {Object.entries(ESCENAS).map(([clave, e]) => (
                      <option key={clave} value={clave}>{e.nombre}</option>
                    ))}
                  </select>
                </label>
                <button formAction={accionPublicar} className="boton chico-b">Aprobar y publicar</button>
                <button formAction={accionDevolver} className="boton secundario chico-b">Devolver al club</button>
              </form>
              <p className="chico">Al publicar se abre la etapa 1 con 30 días de plazo.</p>
            </div>
          ))}
        </section>
      )}

      {rendiciones.length > 0 && (
        <section className="columna adm-seccion-b" id="rendiciones">
          <h2 className="adm-h2">Rendiciones por revisar <span className="adm-cuenta">{rendiciones.length}</span></h2>
          {rendiciones.map((r) => (
            <div key={r.id} className="bloque azul-b">
              <p className="chico">{r.club} · {r.proyecto_titulo}</p>
              <p className="subtitulo">Etapa {r.numero} · {r.etapa_titulo}</p>
              <div>
                <div className="fila"><span className="gris">Recaudado (meta {pesos(r.meta)})</span><b>{pesos(r.recaudado)}</b></div>
                <div className="fila"><span className="gris">Comisión de Club +</span><b>{pesos(comisionDe(r.recaudado, r.arrastre))}</b></div>
                <div className="fila"><span className="gris">Gastado · {r.proveedor} · {fechaLarga(r.fecha_compra)}</span><b>{pesos(r.monto_gastado)}</b></div>
                <div className="fila"><span className="gris">Sobrante que pasa a la etapa siguiente</span><b>{pesos(r.sobrante)}</b></div>
              </div>
              {r.texto && <p className="parrafo">{r.texto}</p>}
              <p className="chico">
                {r.factura_id ? <a className="enlace" href={`/api/archivos/${r.factura_id}`} target="_blank">Ver factura</a> : "Sin factura adjunta"}
                {" · "}
                {r.foto_antes_id ? <a className="enlace" href={`/api/archivos/${r.foto_antes_id}`} target="_blank">Foto de antes</a> : "Sin foto de antes"}
                {" · "}
                {r.foto_despues_id ? <a className="enlace" href={`/api/archivos/${r.foto_despues_id}`} target="_blank">Foto de después</a> : "Sin foto de después"}
              </p>
              {r.monto_gastado > (r.recaudado - comisionDe(r.recaudado, r.arrastre)) && (
                <p className="nota fuerte">
                  Ojo: declara un gasto de {pesos(r.monto_gastado)} y lo disponible era {pesos((r.recaudado - comisionDe(r.recaudado, r.arrastre)))}.
                  La diferencia de {pesos(r.monto_gastado - (r.recaudado - comisionDe(r.recaudado, r.arrastre)))} la puso el club.
                </p>
              )}
              <form className="acciones" style={{ alignItems: "flex-end" }}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="titulo" value={`${r.proyecto_titulo}, etapa ${r.numero}`} />
                <label className="campo" style={{ flexBasis: "100%" }}>
                  Correcciones que pedís, si la devolvés
                  <textarea name="observaciones" rows={2} maxLength={600} placeholder="Por ejemplo: falta la factura, la foto no corresponde." />
                </label>
                <button formAction={accionAprobarRendicion} className="boton chico-b">Aprobar rendición</button>
                <button formAction={accionDevolverRendicion} className="boton secundario chico-b">Pedir correcciones</button>
              </form>
              <p className="chico">Al aprobar se publica la rendición, se avisa por correo a quienes aportaron y se abre la etapa siguiente.</p>
            </div>
          ))}
        </section>
      )}

      {cambiosAlias.length > 0 && (
        <section className="columna adm-seccion-b" id="alias">
          <h2 className="adm-h2">Cambios de alias por aprobar <span className="adm-cuenta">{cambiosAlias.length}</span></h2>
          <div style={{ borderTop: "2px solid var(--marino)" }}>
            {cambiosAlias.map((c) => (
              <div key={c.id} className="fila">
                <span>
                  {c.club}
                  <span className="chico" style={{ display: "block" }}>{c.alias_actual || "Sin cargar"} → {c.alias}</span>
                </span>
                <Link href={`/admin/clubes/${c.club_id}#alias`} className="enlace">Revisar</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {atrasadas.length > 0 && (
        <section className="columna adm-seccion-b" id="atrasadas">
          <h2 className="adm-h2">Rendiciones atrasadas <span className="adm-cuenta">{atrasadas.length}</span></h2>
          <p className="parrafo">Pasaron los 30 días para rendir. La página de cada proyecto ya lo muestra.</p>
          <div style={{ borderTop: "2px solid var(--marino)" }}>
            {atrasadas.map((e) => (
              <div key={e.slug + e.numero} className="fila">
                <span>
                  <Link href={`/admin/proyectos/${e.id}`} className="fuerte">{e.proyecto}</Link>
                  <span className="gris"> · {e.club} · etapa {e.numero}</span>
                </span>
                <b>{e.dias === 1 ? "1 día de atraso" : `${e.dias} días de atraso`}</b>
              </div>
            ))}
          </div>
        </section>
      )}

      {porVencer.length > 0 && (
        <section className="columna adm-seccion-b" id="por-vencer">
          <h2 className="adm-h2">Etapas por vencer <span className="adm-cuenta">{porVencer.length}</span></h2>
          <p className="parrafo">Vencen en los próximos 7 días.</p>
          <div style={{ borderTop: "2px solid var(--marino)" }}>
            {porVencer.map((e) => (
              <div key={e.slug + e.numero} className="fila">
                <span>
                  <Link href={`/proyectos/${e.slug}`} className="fuerte">{e.proyecto}</Link>
                  <span className="gris"> · {e.club} · etapa {e.numero} · {Math.min(100, Math.round((e.recaudado / e.meta) * 100))}%</span>
                </span>
                <b className={e.dias <= 2 ? "azul" : undefined}>
                  {e.dias < 0 ? "Vencida" : e.dias === 0 ? "Vence hoy" : e.dias === 1 ? "Queda 1 día" : `Quedan ${e.dias} días`}
                </b>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="columna adm-seccion-b">
        <h2 className="adm-h2">Por club</h2>
        <div className="desplaza">
          <table className="tabla">
            <thead>
              <tr><th>Club</th><th className="num">Proyectos</th><th className="num">Aportes</th><th className="num">Por confirmar</th><th className="num">Recaudado</th><th className="num">Comisión {Math.round(COMISION * 100)}%</th></tr>
            </thead>
            <tbody>
              {clubes.map((c) => (
                <tr key={c.slug}>
                  <td><Link href={`/clubes/${c.slug}`} className="fuerte">{c.club}</Link></td>
                  <td className="num">{c.proyectos}</td>
                  <td className="num">{c.aportes}</td>
                  <td className="num">{c.pendientes}</td>
                  <td className="num">{pesos(c.recaudado)}</td>
                  <td className="num">{pesos(Math.round(c.recaudado * COMISION))}</td>
                </tr>
              ))}
              <tr>
                <td><b>Total</b></td><td /><td /><td />
                <td className="num"><b>{pesos(total)}</b></td>
                <td className="num"><b>{pesos(Math.round(total * COMISION))}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="columna adm-seccion-b">
        <h2 className="adm-h2">Estado de la instalación</h2>
        <div style={{ borderTop: "2px solid var(--marino)" }}>
          <div className="fila"><span className="gris">Base de datos</span><span>{usaBaseLocal() ? "Local de la demo (PGlite)" : "Postgres (DATABASE_URL)"}</span></div>
          <div className="fila"><span className="gris">Pagos</span><span>{repartoActivo() ? "Mercado Pago con reparto: cada entidad cobra en su cuenta" : mercadoPagoActivo() ? "Mercado Pago con una sola cuenta" : MODO_DEMO ? "Pago simulado (sin credenciales)" : "Solo transferencias"}</span></div>
          <div className="fila"><span className="gris">Correos</span><span>{process.env.RESEND_API_KEY ? "Resend" : "Solo se registran, no salen"}</span></div>
        </div>
        <p className="chico"><Link className="enlace" href="/admin/lanzamiento">Ver qué falta para el lanzamiento</Link></p>
        {MODO_DEMO && (
          <form action={accionReiniciar}>
            <button className="boton secundario chico-b">Reiniciar los datos de ejemplo</button>
            <p className="chico" style={{ marginTop: 6 }}>Borra todo lo cargado y vuelve al punto de partida. Sirve para repetir la demo.</p>
          </form>
        )}
      </section>
    </>
  );
}
