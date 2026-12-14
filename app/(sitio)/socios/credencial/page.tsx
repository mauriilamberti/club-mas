import Link from "next/link";
import { redirect } from "next/navigation";
import { salirSocio } from "@/app/acciones";
import { NIVELES_SOCIO } from "@/lib/config";
import { fechaLarga } from "@/lib/formato";
import { beneficiosVigentes, codigoCredencial, socioActual } from "@/lib/socios";
import { Mases, TarjetaBeneficio } from "@/components/socios";

export const metadata = { title: "Mi credencial", robots: { index: false } };

export default async function Credencial({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const socio = await socioActual();
  if (!socio) redirect("/socios");
  const { demo } = await searchParams;
  const beneficios = await beneficiosVigentes();
  const mios = beneficios.filter((b) => b.nivelMinimo <= socio.nivel.nivel);
  const proximos = beneficios.filter((b) => b.nivelMinimo > socio.nivel.nivel);
  const siguiente = NIVELES_SOCIO.find((n) => n.nivel === socio.nivel.nivel + 1);
  const faltan = siguiente ? siguiente.desde - socio.proyectos.length : 0;

  return (
    <div className="angosta columna cuerpo entra" style={{ gap: 28 }}>
      {demo && (
        <p className="chico">
          Demo: entraste directo. Con los correos activos, a cada persona le llega un enlace a su casilla.
        </p>
      )}
      <div className="credencial">
        <div className="credencial-arriba">
          <span className="credencial-logo">club<i>+</i> <em>socios</em></span>
          <Mases nivel={socio.nivel.nivel} />
        </div>
        <div>
          <p className="credencial-nombre">{socio.nombre}</p>
          <p className="credencial-nivel">{socio.nivel.nombre}</p>
        </div>
        <div className="credencial-abajo">
          <span>N.º {String(socio.id).padStart(5, "0")}</span>
          <span>Desde {fechaLarga(socio.desde)}</span>
        </div>
      </div>
      <p className="chico" style={{ textAlign: "center" }}>
        Mostrá esta pantalla en el club o en el comercio para usar un beneficio.
      </p>
      <div className="bloque" style={{ textAlign: "center", gap: 4 }}>
        <p className="chico">Código de hoy</p>
        <p style={{ fontSize: 28, fontWeight: 800, letterSpacing: 4 }}>{codigoCredencial(socio.id)}</p>
        <p className="chico">
          El comercio lo comprueba en <Link href="/socios/verificar" className="enlace">clubmas.ar/socios/verificar</Link> con tu
          número de socio. Cambia todos los días, así que una captura vieja no sirve.
        </p>
      </div>

      <section className="columna">
        <h2 className="subtitulo">Tus beneficios</h2>
        {mios.length === 0 && <p className="parrafo">Todavía no hay beneficios cargados. Los primeros llegan pronto.</p>}
        {mios.map((b) => <TarjetaBeneficio key={b.id} b={b} />)}
      </section>

      {siguiente && (
        <section className="columna">
          <h2 className="subtitulo">Para llegar a {siguiente.nombre}</h2>
          <p className="parrafo">
            {faltan === 1 ? "Te falta bancar un proyecto más." : `Te falta bancar ${faltan} proyectos más.`}
          </p>
          {proximos.map((b) => <TarjetaBeneficio key={b.id} b={b} bloqueado />)}
          <Link href="/#proyectos" className="boton secundario ancho">Ver los proyectos</Link>
        </section>
      )}

      <section className="columna">
        <h2 className="subtitulo">Proyectos que bancaste</h2>
        <div style={{ borderTop: "2px solid var(--marino)" }}>
          {socio.proyectos.map((p) => (
            <Link key={p.slug} href={`/proyectos/${p.slug}`} className="fila">
              <b style={{ fontWeight: 600 }}>{p.titulo}</b>
              <span className="chico">{p.club}</span>
            </Link>
          ))}
        </div>
      </section>

      <form action={salirSocio} style={{ textAlign: "center" }}>
        <button type="submit" className="boton-texto">Salir de mi credencial</button>
      </form>
    </div>
  );
}
