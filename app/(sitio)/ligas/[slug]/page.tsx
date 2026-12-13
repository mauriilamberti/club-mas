import Link from "next/link";
import { notFound } from "next/navigation";
import { clubesDeLiga, ligaPorSlug, proyectosPublicados } from "@/lib/datos";
import { Flecha } from "@/components/piezas";

export default async function Liga({ params }: { params: Promise<{ slug: string }> }) {
  const liga = await ligaPorSlug((await params).slug);
  if (!liga) notFound();
  const [clubes, proyectos] = await Promise.all([clubesDeLiga(liga.id), proyectosPublicados()]);

  return (
    <div className="media columna cuerpo entra">
      <div>
        <h1 className="titulo">{liga.nombre}</h1>
        <p className="parrafo" style={{ marginTop: 8 }}>{liga.descripcion}</p>
      </div>
      <div>
        <h2 className="rotulo">Clubes</h2>
        {clubes.map((c) => {
          const propios = proyectos.filter((p) => p.clubId === c.id && p.estado === "publicado");
          return (
            <Link key={c.id} href={`/clubes/${c.slug}`} className="item-lista">
              <span className="inicial" aria-hidden="true">{c.nombre.replace(/^Club (Atlético |Deportivo )?/, "")[0]}</span>
              <span style={{ flex: 1 }}>
                <span className="nombre">{c.nombre}</span>
                <span className="chico">
                  {propios.length
                    ? `${propios.length} ${propios.length === 1 ? "proyecto activo" : "proyectos activos"} · ${propios[0].pct}%`
                    : "Sin proyectos activos"}
                </span>
              </span>
              <Flecha />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
