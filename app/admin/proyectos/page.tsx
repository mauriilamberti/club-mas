import Link from "next/link";
import { proyectosTodos } from "@/lib/control";
import { ESTADOS_PROYECTO } from "@/lib/config";
import { fechaCorta, pesos } from "@/lib/formato";


export default async function Proyectos() {
  const lista = await proyectosTodos();
  return (
    <section className="columna">
      <h1 className="titulo">Proyectos<span className="punto">.</span></h1>
      <p className="parrafo">
        Todos los proyectos, en cualquier estado. Tocá uno para editarlo, pausarlo, cancelarlo o extender su plazo. Los
        que esperan revisión se aprueban desde el Tablero.
      </p>
      <div className="desplaza">
        <table className="tabla ancha">
          <thead><tr><th>Proyecto</th><th>Entidad</th><th>Estado</th><th>Etapa</th><th className="num">Recaudado</th><th>Cargado</th></tr></thead>
          <tbody>
            {lista.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/admin/proyectos/${p.id}`} className="fuerte enlace">{p.titulo}</Link></td>
                <td>{p.club}</td>
                <td className={p.estado === "en_revision" || p.estado === "pausado" ? "azul" : undefined}>{ESTADOS_PROYECTO[p.estado]}</td>
                <td>{p.etapa ? `${p.etapa} de ${p.etapas}` : `${p.etapas} en total`}</td>
                <td className="num">{pesos(p.recaudado)}</td>
                <td>{fechaCorta(p.creado_el)}</td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={6}>Todavía no hay proyectos.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
