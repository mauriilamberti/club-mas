import Link from "next/link";
import type { Proyecto } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { Barra } from "./avance";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="logo" aria-label="Club +, ir al inicio">
      club<span>+</span>
    </Link>
  );
}

/** Escudo del club. Si todavía no subió uno, un círculo con su inicial. */
export function Escudo({ id, nombre, clase = "" }: { id: string | null; nombre: string; clase?: string }) {
  if (id) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={`escudo ${clase}`} src={`/api/archivos/${id}`} alt={`Escudo de ${nombre}`} />;
  }
  return (
    <span className={`inicial ${clase}`} aria-hidden="true">
      {nombre.replace(/^Club (Atlético |Deportivo )?/, "")[0]}
    </span>
  );
}

/** Nombre del club con su escudo chico al lado. */
export function ClubChico({ p }: { p: Proyecto }) {
  return (
    <span className="club-chico">
      <Escudo id={p.clubEscudoId} nombre={p.clubNombre} clase="mini" />
      {p.clubNombre}
    </span>
  );
}

/** La frase que manda en cada pantalla: "Faltan $X para prender las luces." */
export function Frase({ p }: { p: Proyecto }) {
  if (p.estado === "finalizado") return <>Proyecto completo. Gracias a todos.</>;
  if (p.completa) return <>Etapa completa. Gracias a todos.</>;
  if (p.vencida)
    return (
      <>
        Se juntaron <span className="azul">{pesos(p.recaudado)}</span> para {p.necesidad}.
      </>
    );
  return (
    <>
      Faltan <span className="azul">{pesos(p.falta)}</span> para {p.necesidad}.
    </>
  );
}

export function fraseTexto(p: Proyecto) {
  if (p.estado === "finalizado") return "Proyecto completo. Gracias a todos.";
  if (p.completa) return "Etapa completa. Gracias a todos.";
  if (p.vencida) return `Se juntaron ${pesos(p.recaudado)} para ${p.necesidad}.`;
  return `Faltan ${pesos(p.falta)} para ${p.necesidad}.`;
}

export function etapaTexto(p: Proyecto) {
  return `Etapa ${p.etapaNumero} de ${p.etapasTotal}`;
}

/** Proyecto en una lista: club, frase, barra y porcentaje. */
export function TarjetaProyecto({ p, conClub = true }: { p: Proyecto; conClub?: boolean }) {
  return (
    <Link href={`/proyectos/${p.slug}`} className="tarjeta-proyecto">
      {conClub && <ClubChico p={p} />}
      <span className="frase frase-m">
        <Frase p={p} />
      </span>
      <Barra pct={p.pct} />
      <span className="bajo-barra">
        <span>
          <b>{p.pct}%</b> de {pesos(p.meta)}
        </span>
        <span>{etapaTexto(p)}</span>
      </span>
    </Link>
  );
}

export function Flecha() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export function Tilde({ color = "#0B74D1", lado = 16 }: { color?: string; lado?: number }) {
  return (
    <svg aria-hidden="true" width={lado} height={lado} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** "Quedan 18 días", "Queda 1 día", "Último día". */
export function plazoTexto(p: Proyecto) {
  if (p.diasRestantes === null || !p.abierta) return "";
  if (p.diasRestantes <= 0) return "Último día";
  return p.diasRestantes === 1 ? "Queda 1 día" : `Quedan ${p.diasRestantes} días`;
}

/**
 * Animación de entrada: se ve una vez por visita, la primera vez que se abre el sitio.
 * Es solo CSS; el script la saltea si ya se vio en esta pestaña.
 */
export function Entrada() {
  const guion = `(function(){var e=document.currentScript.previousElementSibling;try{if(sessionStorage.getItem("cm_entrada")||matchMedia("(prefers-reduced-motion: reduce)").matches){e.hidden=true;return}sessionStorage.setItem("cm_entrada","1")}catch(_){}window.__entradaHasta=performance.now()+2100})()`;
  return (
    <>
      <div className="entrada" aria-hidden="true" suppressHydrationWarning>
        <div className="entrada-logo">
          <span className="entrada-club">club</span>
          <span className="entrada-mas">+</span>
        </div>
        <p className="entrada-frase">
          Entre todos somos <b>más club.</b>
        </p>
      </div>
      <script dangerouslySetInnerHTML={{ __html: guion }} />
    </>
  );
}
