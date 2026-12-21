import Link from "next/link";
import { deportistas, elegirDestacado, ligas, proyectosPublicados } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { Barra, EscenaViva } from "@/components/avance";
import { escenaDe } from "@/components/escenas";
import { OpcionA, OpcionB, OpcionC } from "@/components/inicio-opciones";
import "./opciones.css";
import { ClubChico, Flecha, Frase, TarjetaProyecto, etapaTexto, plazoTexto } from "@/components/piezas";

export default async function Inicio({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const { v } = await searchParams;
  const [proyectos, listaLigas, listaDeportistas] = await Promise.all([proyectosPublicados(), ligas(), deportistas()]);
  const destacado = elegirDestacado(proyectos);
  const otros = proyectos.filter((p) => p.id !== destacado?.id);

  const datos = { proyectos, destacado, ligas: listaLigas, deportistas: listaDeportistas };
  if (v === "a") return <OpcionA {...datos} />;
  if (v === "b") return <OpcionB {...datos} />;
  if (v === "c") return <OpcionC {...datos} />;

  return (
    <div className="entra">
      {destacado ? (
        <section className="destacado">
          <Link href={`/proyectos/${destacado.slug}`} className="dibujo" aria-label={destacado.titulo}>
            <EscenaViva escena={destacado.escena} pct={destacado.pct} />
            <p className="chico" style={{ marginTop: 8 }}>{escenaDe(destacado.escena).pie}</p>
          </Link>
          <div className="texto">
            <p className="rotulo">Proyecto destacado</p>
            <ClubChico p={destacado} />
            <h1 className="frase frase-xl">
              <Frase p={destacado} />
            </h1>
            <Barra pct={destacado.pct} clase="alta" />
            <div className="bajo-barra" style={{ fontSize: 15 }}>
              <span>
                <b>{destacado.pct}%</b> de {pesos(destacado.meta)}
              </span>
              <span>{destacado.aportes} aportes</span>
              <span>{[etapaTexto(destacado), plazoTexto(destacado)].filter(Boolean).join(" · ")}</span>
            </div>
            <Link href={`/proyectos/${destacado.slug}`} className="boton grande" style={{ alignSelf: "flex-start" }}>
              Ver y aportar <span className="mas" aria-hidden="true">+</span>
            </Link>
            <p className="chico">Aportás en menos de dos minutos, sin registrarte.</p>
          </div>
        </section>
      ) : (
        <section className="columna" style={{ padding: "40px 0" }}>
          <h1 className="frase frase-xl">Aportá a un proyecto de tu club<span className="punto">.</span></h1>
          <p className="parrafo">Todavía no hay proyectos publicados.</p>
        </section>
      )}

      {otros.length > 0 && (
        <section id="proyectos">
          <h2 className="rotulo" style={{ marginBottom: 16 }}>Más proyectos</h2>
          <div className="grilla-proyectos">
            {otros.map((p) => (
              <TarjetaProyecto key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      <section id="ligas" className="bloque" style={{ marginTop: 24 }}>
        <h2 className="rotulo">Buscar por liga o entidad</h2>
        <div>
          {listaLigas.map((l) => (
            <Link key={l.id} href={`/ligas/${l.slug}`} className="item-lista">
              <span>
                <span className="nombre">{l.nombre}</span>
                <span className="chico">
                  {l.clubes} {l.clubes === 1 ? "club con proyecto activo" : "clubes con proyectos activos"}
                </span>
              </span>
              <Flecha />
            </Link>
          ))}
        </div>
        <p className="chico">Otras ligas y entidades deportivas de Jujuy se van a ir sumando.</p>
      </section>

      {listaDeportistas.length > 0 && (
        <section id="deportistas" className="bloque" style={{ marginTop: 24 }}>
          <h2 className="rotulo">Deportistas independientes</h2>
          <p className="parrafo">
            Jujeños que compiten por su cuenta, solos o en pareja, y juntan para viajar a una competencia. Cada uno tiene la
            identidad verificada por Club + y el aval de su federación, asociación o club.
          </p>
          <div>
            {listaDeportistas.map((d) => (
              <Link key={d.id} href={`/clubes/${d.slug}`} className="item-lista">
                <span>
                  <span className="nombre">{d.nombre}</span>
                  <span className="chico">{[d.disciplina, d.ciudad].filter(Boolean).join(" · ")}</span>
                </span>
                <Flecha />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
