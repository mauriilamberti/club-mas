import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clubPorSlug, fotosDeClub, notasDeClub, proyectosDeClub } from "@/lib/datos";
import { fechaLarga } from "@/lib/formato";
import { Escudo, TarjetaProyecto } from "@/components/piezas";
import { Galeria, TextoLargo } from "@/components/galeria";
import { esDeportista, TIPOS_ENTIDAD } from "@/lib/config";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const club = await clubPorSlug((await params).slug);
  return { title: club?.nombre, description: club?.lema || club?.historia.slice(0, 150) };
}

/** Sobre un color propio, ¿se lee mejor texto blanco o azul marino? */
function textoSobre(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? "#0b1628" : "#ffffff";
}

/** Perfil público de una entidad: club, deportista o pareja. */
export default async function PaginaClub({ params }: Props) {
  const club = await clubPorSlug((await params).slug);
  if (!club || club.suspendido) notFound();
  const [todos, notas, fotos] = await Promise.all([proyectosDeClub(club.id), notasDeClub(club.id), fotosDeClub(club.id)]);
  const depo = esDeportista(club.tipo);
  const pareja = club.tipo === "pareja";
  const proyectos = todos.filter((p) => p.estado === "publicado" || p.estado === "finalizado");
  const acento = club.color || "#0b1628";
  const lugar = [club.barrio, club.ciudad].filter(Boolean).join(", ");
  const datos = [
    depo ? `${TIPOS_ENTIDAD[club.tipo]}${club.disciplina ? ` · ${club.disciplina}` : ""}` : "",
    lugar,
    club.fundacion ? (depo ? `Compite desde ${club.fundacion}` : `Desde ${club.fundacion}`) : "",
  ].filter(Boolean);
  const secciones: [string, string][] = [
    [depo && !pareja ? "Quién soy" : "Quiénes somos", club.historia],
    [depo && !pareja ? "Qué busco" : "Qué buscamos", club.objetivos],
    [depo && !pareja ? "Qué ofrezco" : "Qué ofrecemos", club.ofrece],
    [depo ? "Resultados y calendario" : "Qué hacemos", club.actividades],
    [depo ? "Quién acompaña" : "Quién lo conduce", club.conduccion],
  ];

  return (
    <div className="media columna cuerpo entra perfil" style={{ "--acento": acento, "--sobre-acento": textoSobre(acento) } as React.CSSProperties}>
      <header className="perfil-cabeza">
        <div className={`perfil-portada${club.portadaId ? "" : " lisa"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {club.portadaId && <img src={`/api/archivos/${club.portadaId}`} alt={`Portada de ${club.nombre}`} />}
        </div>
        <div className="perfil-identidad">
          <span className="perfil-escudo"><Escudo id={club.escudoId} nombre={club.nombre} clase="grande" /></span>
          <div>
            <h1 className="titulo">{club.nombre}</h1>
            {club.lema && <p className="perfil-lema">{club.lema}</p>}
          </div>
        </div>
        <p className="chico">
          {club.ligaSlug && <><Link href={`/ligas/${club.ligaSlug}`} className="enlace">{club.ligaNombre}</Link>{datos.length > 0 && " · "}</>}
          {datos.join(" · ")}
        </p>
        {depo && (club.avalEntidad || club.identidadVerificada) && (
          <p className="chico">
            {club.avalEntidad && <>Con el aval de <b className="fuerte">{club.avalEntidad}</b></>}
            {club.avalEntidad && club.identidadVerificada && " · "}
            {club.identidadVerificada && "Identidad verificada por Club +"}
          </p>
        )}
        {(club.instagram || club.facebook) && (
          <p className="perfil-redes">
            {club.instagram && <a href={`https://www.instagram.com/${club.instagram}`} target="_blank" rel="noopener nofollow">Instagram</a>}
            {club.facebook && <a href={`https://www.facebook.com/${club.facebook}`} target="_blank" rel="noopener nofollow">Facebook</a>}
          </p>
        )}
      </header>

      <section>
        <h2 className="perfil-rotulo">{proyectos.length === 1 ? "Su proyecto" : "Sus proyectos"}</h2>
        {proyectos.length === 0 && <p className="parrafo">{depo ? "Todavía no tiene proyectos publicados." : "Este club todavía no tiene proyectos publicados."}</p>}
        {proyectos.map((p) => (
          <div key={p.id} style={{ marginBottom: 16 }}>
            <TarjetaProyecto p={p} conClub={false} />
            <p className="parrafo">{p.descripcion}</p>
          </div>
        ))}
      </section>

      <section id="perfil" className="perfil-secciones">
        {secciones.filter(([, texto]) => texto).map(([titulo, texto]) => (
          <div key={titulo}>
            <h2 className="perfil-rotulo">{titulo}</h2>
            <TextoLargo texto={texto} corte={700} />
          </div>
        ))}
      </section>

      {fotos.length > 0 && (
        <section>
          <h2 className="perfil-rotulo">Fotos</h2>
          <Galeria imagenes={fotos} nombre={club.nombre} />
        </section>
      )}

      {notas.length > 0 && (
        <section>
          <h2 className="perfil-rotulo">Novedades</h2>
          {notas.map((n) => (
            <p key={n.fecha + n.texto} className="parrafo" style={{ marginTop: 6 }}>
              <span className="fuerte">{fechaLarga(n.fecha)}.</span> {n.texto}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
