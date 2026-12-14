import { CompartirHistorias } from "@/components/compartir";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clubPorId, empresasDeProyecto, esVisible, etapasDeProyecto, imagenesDeProyecto, muro, proyectoPorSlug } from "@/lib/datos";
import { Galeria, TextoLargo } from "@/components/galeria";
import { fechaLarga, pesos } from "@/lib/formato";
import { Barra, EscenaViva, Porcentaje } from "@/components/avance";
import { AporteRapido } from "@/components/aportar";
import { esDeportista, nombreNivel, TIPOS_ENTIDAD, urlBase } from "@/lib/config";
import { escenaDe } from "@/components/escenas";
import { Escudo, Frase, Tilde, etapaTexto, fraseTexto, plazoTexto } from "@/components/piezas";

type Props = { params: Promise<{ slug: string }> };

async function cargar(slug: string) {
  const p = await proyectoPorSlug(slug);
  // Los proyectos en revisión o borrador no son públicos.
  return p && esVisible(p.estado) && !p.clubSuspendido ? p : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await cargar((await params).slug);
  if (!p) return {};
  const titulo = `${fraseTexto(p)} ${p.clubNombre}`;
  const imagen = `/api/compartir/${p.slug}?formato=og`;
  return {
    title: p.titulo,
    description: p.descripcion,
    openGraph: { title: titulo, description: p.descripcion, images: [{ url: imagen, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: titulo, images: [imagen] },
  };
}

export default async function PaginaProyecto({ params }: Props) {
  const p = await cargar((await params).slug);
  if (!p) notFound();
  const [etapas, aportantes, empresas, imagenes, club] = await Promise.all([
    etapasDeProyecto(p.id),
    muro(p.id),
    empresasDeProyecto(p.id),
    imagenesDeProyecto(p.id),
    clubPorId(p.clubId),
  ]);
  const ig = empresas.igualacion;

  return (
    <>
      <div className="proyecto entra">
        <div className="arriba">
          <div>
            <Link href={`/clubes/${p.clubSlug}`} className="club-chico">
              <Escudo id={p.clubEscudoId} nombre={p.clubNombre} clase="mini" />
              {p.clubNombre}
            </Link>
            <h1 className="frase frase-l" style={{ marginTop: 10 }}>
              <Frase p={p} />
            </h1>
            <p className="parrafo" style={{ marginTop: 10 }}>{p.titulo}</p>
            {esDeportista(p.clubTipo) && (
              <p className="chico" style={{ marginTop: 6 }}>
                {TIPOS_ENTIDAD[p.clubTipo]}{p.clubDisciplina ? ` · ${p.clubDisciplina}` : ""}
                {p.clubAval ? ` · Con el aval de ${p.clubAval}` : ""}
              </p>
            )}
            {p.competencia && (
              <p className="nota" style={{ marginTop: 10 }}>
                <b className="fuerte">Para competir en {p.competencia}</b>
                {p.competenciaLugar ? `, en ${p.competenciaLugar}` : ""}
                {p.competenciaFecha ? `, el ${fechaLarga(p.competenciaFecha)}` : ""}.
                {p.competenciaNota ? ` Cambió la competencia: ${p.competenciaNota} Lo recaudado se usa para esta.` : ""}
              </p>
            )}
            {empresas.patrocinador && (
              <p className="patrocina">Proyecto patrocinado por <b>{empresas.patrocinador}</b></p>
            )}
          </div>
          <div>
            <EscenaViva escena={p.escena} pct={p.pct} />
            <p className="chico" style={{ marginTop: 8 }}>{escenaDe(p.escena).pie}</p>
          </div>
        </div>

        <aside className="lateral">
          <div className="bloque" style={{ borderTop: 0, paddingTop: 0 }}>
            <div className="fila-gigante">
              <Porcentaje pct={p.pct} />
              <span className="chico" style={{ textAlign: "right" }}>
                {etapaTexto(p)}
                {plazoTexto(p) && (
                  <>
                    <br />
                    <b className="fuerte">{plazoTexto(p)}</b>
                  </>
                )}
              </span>
            </div>
            <Barra pct={p.pct} clase="alta" />
            <div className="bajo-barra">
              <span>
                <b>{pesos(p.recaudado)}</b> de {pesos(p.meta)}
              </span>
              <span>{p.aportes} aportes</span>
            </div>
          </div>
          {ig && !ig.cerrada && p.abierta && ig.igualado < ig.tope && (
            <div className="iguala">
              <p className="iguala-titulo">Tu aporte vale doble<span className="mas" aria-hidden="true"> +</span></p>
              <p>
                Por cada $1 que pongas, <b>{ig.nombre}</b> pone otro, hasta {pesos(ig.tope)}.
                {ig.igualado > 0 && <> Ya lleva igualados <b>{pesos(ig.igualado)}</b>.</>}
              </p>
              <p className="iguala-chico">Lo igualado se suma a la barra cuando la empresa transfiere y el club lo confirma.</p>
            </div>
          )}
          {ig && (ig.cerrada || !p.abierta || ig.igualado >= ig.tope) && (
            <p className="nota"><b className="fuerte">{ig.nombre}</b> igualó {pesos(ig.igualado)} de los aportes de la gente.</p>
          )}
          {p.rendicionAtrasada && esPublicoActivo(p.estado) && (
            <p className="error">
              El club tenía hasta el {fechaLarga(p.rendirHasta)} para rendir esta etapa y todavía no lo hizo. Club + le está reclamando la rendición.
            </p>
          )}
          {p.adelanta && p.abierta && (
            <p className="nota">
              La etapa {p.etapaNumero} ya llegó a la meta y el club está comprando. Lo que aportes ahora suma a la etapa {p.etapaNumero + 1}
              {p.adelantado > 0 ? `, que ya lleva ${pesos(p.adelantado)}.` : "."}
            </p>
          )}
          {p.abierta ? (
            <AporteRapido slug={p.slug} />
          ) : (
            <p className="nota">{mensajeCerrado(p)}</p>
          )}
        </aside>

        <div className="resto">
          <div>
            <h2 className="subtitulo">Para qué es la plata</h2>
            <p className="parrafo" style={{ marginTop: 4 }}>{p.descripcion}</p>
            <p className="chico fuerte" style={{ marginTop: 8 }}>Presupuesto revisado por Club + antes de publicar.</p>
          </div>

          {(p.detalle || p.beneficia || imagenes.length > 0) && (
            <div id="detalle" className="detalle-proyecto">
              {p.detalle && (
                <div>
                  <h2 className="subtitulo" style={{ marginBottom: 4 }}>El proyecto completo</h2>
                  <TextoLargo texto={p.detalle} />
                </div>
              )}
              {p.beneficia && (
                <div>
                  <h2 className="subtitulo" style={{ marginBottom: 4 }}>A quiénes beneficia</h2>
                  <p className="parrafo">{p.beneficia}</p>
                </div>
              )}
              {imagenes.length > 0 && (
                <div>
                  <h2 className="subtitulo" style={{ marginBottom: 8 }}>Planos e imágenes</h2>
                  <Galeria imagenes={imagenes} nombre={p.titulo} />
                </div>
              )}
            </div>
          )}

          {club && (
            <div>
              <h2 className="subtitulo" style={{ marginBottom: 8 }}>Quién lo lleva adelante</h2>
              <Link href={`/clubes/${club.slug}`} className="ficha-entidad" style={club.color ? ({ "--acento": club.color } as React.CSSProperties) : undefined}>
                <Escudo id={club.escudoId} nombre={club.nombre} clase="grande" />
                <span>
                  <b>{club.nombre}</b>
                  {(club.lema || club.historia) && <span className="chico">{club.lema || club.historia.slice(0, 110)}</span>}
                  <span className="enlace">Ver su perfil</span>
                </span>
              </Link>
            </div>
          )}

          <div>
            <h2 className="subtitulo" style={{ marginBottom: 8 }}>Etapas</h2>
            {etapas.map((e) => {
              const actual = e.id === p.etapaId && e.estado !== "rendida";
              return (
                <div key={e.id} className={`etapa${actual ? " actual" : ""}`}>
                  <div className="cab">
                    <span>Etapa {e.numero} · {e.titulo}</span>
                    <span>{pesos(e.meta)}</span>
                  </div>
                  {e.estado === "rendida" && (
                    <>
                      <span className="estado fuerte" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Tilde /> {e.recaudado >= e.meta ? "Completada y rendida" : "Cerrada y rendida"}
                      </span>
                      <Link href={`/proyectos/${p.slug}/rendicion/${e.numero}`} className="boton secundario chico-b" style={{ alignSelf: "flex-start" }}>
                        Ver rendición y fotos
                      </Link>
                    </>
                  )}
                  {e.estado === "en_curso" && <span className="estado">En curso{e.fechaLimite ? ` · hasta el ${fechaLarga(e.fechaLimite)}` : ""}</span>}
                  {e.estado === "completa" && <span className="estado">Completa. El club está comprando y preparando la rendición.</span>}
                  {e.estado === "pendiente" && (
                    <span className="estado">Se abre cuando la etapa {e.numero - 1} esté rendida con factura y fotos</span>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <h2 className="subtitulo" style={{ marginBottom: 8 }}>Quiénes ya aportaron</h2>
            <div style={{ borderTop: "2px solid var(--marino)" }}>
              {aportantes.length === 0 && <p className="fila gris">Todavía nadie. Podés ser la primera persona.</p>}
              {aportantes.map((a, i) => (
                <div key={i} className="fila">
                  <b style={{ fontWeight: 600 }}>{a.nombre}</b>
                  {a.empresa && <span className="chico">empresa</span>}
                  {a.nivelSocio >= 2 && <Link href="/socios" className="marca-socio" title="Bancó más de un proyecto">{nombreNivel(a.nivelSocio)}</Link>}
                </div>
              ))}
            </div>
            <p className="chico" style={{ marginTop: 8 }}>No se publican montos, DNI ni correos.</p>
          </div>

          <div>
            <h2 className="subtitulo" style={{ marginBottom: 4 }}>Pasalo</h2>
            <p className="parrafo" style={{ marginBottom: 10 }}>Compartir el proyecto también ayuda: cada persona que lo ve puede sumar.</p>
            <CompartirHistorias
              imagen={`/api/compartir/${p.slug}?formato=historia`}
              enlace={`${urlBase()}/proyectos/${p.slug}`}
              mensaje={`${fraseTexto(p)} ${p.clubNombre}. Sumate:`}
              archivo={`club-mas-${p.slug}.png`}
            />
            <p className="chico" style={{ marginTop: 14 }}>
              ¿Tenés una empresa o un comercio? <Link href={`/proyectos/${p.slug}/empresas`} className="enlace">Sumala al proyecto</Link>.
            </p>
          </div>
        </div>
      </div>

      {p.abierta && (
        <div className="barra-fija">
          <Link href={`/proyectos/${p.slug}/aportar`} className="boton ancho">
            Aportar <span className="mas" aria-hidden="true">+</span>
          </Link>
        </div>
      )}
    </>
  );
}

function esPublicoActivo(estado: string) {
  return estado === "publicado" || estado === "pausado";
}

function mensajeCerrado(p: { estado: string; completa: boolean; vencida: boolean; observaciones: string }) {
  if (p.estado === "pausado") return `Este proyecto está en pausa y por ahora no recibe aportes.${p.observaciones ? ` ${p.observaciones}` : ""}`;
  if (p.estado === "cancelado")
    return `Este proyecto fue cancelado y ya no recibe aportes.${p.observaciones ? ` ${p.observaciones}` : ""} Lo que se juntó hasta acá se rinde igual, con resumen de la compra y fotos.`;
  if (p.estado === "finalizado") return "Este proyecto terminó. Podés ver la rendición de cada etapa más abajo.";
  if (p.completa) return "La última etapa está completa y el proyecto ya no recibe aportes. El club está comprando y preparando la rendición.";
  if (p.vencida) return "El plazo de esta etapa terminó. El club compra lo que alcance con lo recaudado y lo rinde igual.";
  return "Este proyecto no está recibiendo aportes en este momento.";
}
