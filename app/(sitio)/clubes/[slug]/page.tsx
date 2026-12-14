import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clubPorSlug, fotosDeClub, notasDeClub, proyectosDeClub } from "@/lib/datos";
import { fechaLarga } from "@/lib/formato";
import { Escudo, TarjetaProyecto } from "@/components/piezas";
import { esDeportista, TIPOS_ENTIDAD } from "@/lib/config";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ ver?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const club = await clubPorSlug((await params).slug);
  return { title: club?.nombre };
}

export default async function PaginaClub({ params, searchParams }: Props) {
  const club = await clubPorSlug((await params).slug);
  if (!club || club.suspendido) notFound();
  const verClub = (await searchParams).ver === "club";
  const [todos, notas, fotos] = await Promise.all([proyectosDeClub(club.id), notasDeClub(club.id), fotosDeClub(club.id)]);
  const depo = esDeportista(club.tipo);
  const pareja = club.tipo === "pareja";
  const proyectos = todos.filter((p) => p.estado === "publicado" || p.estado === "finalizado");

  return (
    <div className="media columna cuerpo entra">
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Escudo id={club.escudoId} nombre={club.nombre} clase="grande" />
        <div>
          <h1 className="titulo" style={{ fontSize: 26 }}>{club.nombre}</h1>
          <p className="chico" style={{ marginTop: 4 }}>
            {club.ligaSlug && <Link href={`/ligas/${club.ligaSlug}`}>{club.ligaNombre}</Link>}
            {club.ligaSlug && " · "}
            {depo && `${TIPOS_ENTIDAD[club.tipo]}${club.disciplina ? ` · ${club.disciplina}` : ""} · `}
            {[club.barrio, club.ciudad].filter(Boolean).join(", ")}
          </p>
          {depo && (club.avalEntidad || club.identidadVerificada) && (
            <p className="chico" style={{ marginTop: 4 }}>
              {club.avalEntidad && <>Con el aval de <b className="fuerte">{club.avalEntidad}</b></>}
              {club.avalEntidad && club.identidadVerificada && " · "}
              {club.identidadVerificada && "Identidad verificada por Club +"}
            </p>
          )}
        </div>
      </div>

      <nav className="pestanas" aria-label="Secciones">
        <Link href={`/clubes/${club.slug}`} aria-current={verClub ? undefined : "page"} scroll={false}>Proyecto</Link>
        <Link href={`/clubes/${club.slug}?ver=club`} aria-current={verClub ? "page" : undefined} scroll={false}>{depo ? (pareja ? "Quiénes son" : "Quién es") : "Club"}</Link>
      </nav>

      {!verClub && (
        <div>
          {proyectos.length === 0 && <p className="parrafo">{depo ? "Todavía no tiene proyectos publicados." : "Este club todavía no tiene proyectos publicados."}</p>}
          {proyectos.map((p) => (
            <div key={p.id} style={{ marginBottom: 16 }}>
              <TarjetaProyecto p={p} conClub={false} />
              <p className="parrafo">{p.descripcion}</p>
            </div>
          ))}
        </div>
      )}

      {verClub && (
        <div className="bloque" style={{ gap: 16 }}>
          {fotos.length > 0 && (
            <div className="fotos-club">
              {fotos.map((f) => (
                <figure key={f.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/archivos/${f.archivoId}`} alt={f.pie || `Foto de ${club.nombre}`} loading="lazy" />
                  {f.pie && <figcaption>{f.pie}</figcaption>}
                </figure>
              ))}
            </div>
          )}
          <div>
            <h2 className="subtitulo">{depo && !pareja ? "Quién soy" : "Quiénes somos"}</h2>
            <p className="parrafo">{club.historia}</p>
          </div>
          <div>
            <h2 className="subtitulo">{depo ? "Quién acompaña" : "Quién lo conduce"}</h2>
            <p className="parrafo">{club.conduccion}</p>
          </div>
          <div>
            <h2 className="subtitulo">{depo ? "Resultados y calendario" : "Qué hacemos"}</h2>
            <p className="parrafo">{club.actividades}</p>
          </div>
          {notas.length > 0 && (
            <div>
              <h2 className="subtitulo">Notas</h2>
              {notas.map((n) => (
                <p key={n.fecha + n.texto} className="parrafo" style={{ marginTop: 6 }}>
                  <span className="fuerte">{fechaLarga(n.fecha)}.</span> {n.texto}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
