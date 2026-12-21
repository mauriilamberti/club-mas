import Link from "next/link";
import type { Proyecto } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { Barra, EscenaViva } from "@/components/avance";
import { ClubChico, Flecha, Frase, etapaTexto, plazoTexto } from "@/components/piezas";

type Liga = { id: number; slug: string; nombre: string; clubes: number };
type Deportista = { id: number; slug: string; nombre: string; disciplina: string; ciudad: string };
export type DatosInicio = { proyectos: Proyecto[]; destacado: Proyecto | null; ligas: Liga[]; deportistas: Deportista[] };

function TarjetaFoto({ p, sello }: { p: Proyecto; sello?: string }) {
  return (
    <Link href={`/proyectos/${p.slug}`} className="tf">
      <span className="tf-dibujo">
        <EscenaViva escena={p.escena} pct={p.pct} />
        {sello && <span className="tf-sello">{sello}</span>}
      </span>
      <span className="tf-cuerpo">
        <ClubChico p={p} />
        <span className="frase tf-frase">
          <Frase p={p} />
        </span>
        <Barra pct={p.pct} />
        <span className="bajo-barra">
          <span>
            <b>{p.pct}%</b> de {pesos(p.meta)}
          </span>
          <span>{plazoTexto(p) || etapaTexto(p)}</span>
        </span>
      </span>
    </Link>
  );
}

const PASOS = [
  ["Elegís un proyecto", "Cada uno dice qué se compra, cuánto sale y cuánto falta. El presupuesto lo revisa Club +."],
  ["Aportás en dos minutos", "Con Mercado Pago o transferencia al club, desde $2.000 y sin registrarte."],
  ["Ves en qué se usó", "Al cerrar la etapa el club rinde la compra con el resumen y fotos del antes y el después."],
];

function Pasos({ titulo = "Cómo funciona" }: { titulo?: string }) {
  return (
    <section className="pasos">
      <h2 className="op-h2">{titulo}</h2>
      <ol>
        {PASOS.map(([t, d], i) => (
          <li key={t}>
            <span className="num">{i + 1}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </li>
        ))}
      </ol>
      <Link href="/como-funciona" className="enlace">Ver el detalle completo</Link>
    </section>
  );
}

function Explorar({ ligas, deportistas }: { ligas: Liga[]; deportistas: Deportista[] }) {
  return (
    <section id="ligas" className="explorar">
      <div>
        <h2 className="op-h2">Ligas y clubes</h2>
        {ligas.map((l) => (
          <Link key={l.id} href={`/ligas/${l.slug}`} className="ficha">
            <span className="ficha-icono" aria-hidden="true">{l.nombre.replace(/^Liga /, "")[0]}</span>
            <span>
              <b>{l.nombre}</b>
              <small>{l.clubes} {l.clubes === 1 ? "club con proyecto activo" : "clubes con proyectos activos"}</small>
            </span>
            <Flecha />
          </Link>
        ))}
        <p className="chico">Otras ligas y entidades de Jujuy se van a ir sumando.</p>
      </div>
      {deportistas.length > 0 && (
        <div id="deportistas">
          <h2 className="op-h2">Deportistas independientes</h2>
          {deportistas.map((d) => (
            <Link key={d.id} href={`/clubes/${d.slug}`} className="ficha">
              <span className="ficha-icono redondo" aria-hidden="true">{d.nombre[0]}</span>
              <span>
                <b>{d.nombre}</b>
                <small>{[d.disciplina, d.ciudad].filter(Boolean).join(" · ")}</small>
              </span>
              <Flecha />
            </Link>
          ))}
          <p className="chico">Identidad verificada por Club + y aval de su federación, asociación o club.</p>
        </div>
      )}
    </section>
  );
}

function BandaClubes() {
  return (
    <section className="banda-clubes">
      <div>
        <h2>¿Sos de un club o competís por tu cuenta?</h2>
        <p>Publicá tu proyecto, juntá por etapas y rendí con fotos. Club + te acompaña en todo el proceso.</p>
      </div>
      <Link href="/como-funciona" className="boton claro">
        Sumar mi club <span className="mas" aria-hidden="true">+</span>
      </Link>
    </section>
  );
}

/** Inicio: el proyecto destacado al frente, sobre azul marino. */
export function InicioSitio({ proyectos, destacado, ligas, deportistas }: DatosInicio) {
  const otros = proyectos.filter((p) => p.id !== destacado?.id);
  return (
    <div className="op op-b entra">
      {!destacado && (
        <section className="b-hero b-vacio">
          <div className="b-texto">
            <p className="b-lema">Entre todos somos más club.</p>
            <h1 className="frase b-titulo">Aportá a un proyecto de tu club.</h1>
            <p className="b-nota">Todavía no hay proyectos publicados.</p>
          </div>
        </section>
      )}
      {destacado && (
        <section className="b-hero">
          <div className="b-texto">
            <p className="b-lema">Entre todos somos más club.</p>
            <ClubChico p={destacado} />
            <h1 className="frase b-titulo">
              <Frase p={destacado} />
            </h1>
            <Barra pct={destacado.pct} clase="alta oscura" />
            <div className="bajo-barra">
              <span>
                <b>{destacado.pct}%</b> de {pesos(destacado.meta)}
              </span>
              <span>{destacado.aportes} aportes</span>
              <span>{plazoTexto(destacado)}</span>
            </div>
            <div className="a-botones">
              <Link href={`/proyectos/${destacado.slug}`} className="boton grande claro">
                Aportar a este proyecto <span className="mas" aria-hidden="true">+</span>
              </Link>
              {otros.length > 0 && (
                <Link href="#proyectos" className="b-otro">
                  {otros.length === 1 ? "Ver el otro proyecto" : `Ver los otros ${otros.length} proyectos`}
                </Link>
              )}
            </div>
          </div>
          <Link href={`/proyectos/${destacado.slug}`} className="b-dibujo" aria-label={destacado.titulo}>
            <EscenaViva escena={destacado.escena} pct={destacado.pct} />
          </Link>
        </section>
      )}

      <ul className="b-garantias">
        <li><b>Presupuesto revisado</b>Club + controla cada pedido antes de publicarlo.</li>
        <li><b>Por etapas de 30 días</b>Se junta de a tramos, con una meta clara.</li>
        <li><b>Rendición con fotos</b>Ves la compra hecha y el antes y el después.</li>
      </ul>

      {otros.length > 0 && (
      <section id="proyectos">
        <h2 className="op-h2">Más proyectos</h2>
        <div className="grilla-tf">
          {otros.map((p) => (
            <TarjetaFoto key={p.id} p={p} />
          ))}
        </div>
      </section>
      )}

      <Pasos titulo="Aportar es así de simple" />
      <Explorar ligas={ligas} deportistas={deportistas} />
      <BandaClubes />
    </div>
  );
}
