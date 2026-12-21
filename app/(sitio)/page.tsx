import { deportistas, elegirDestacado, ligas, proyectosPublicados } from "@/lib/datos";
import { InicioSitio } from "@/components/inicio";
import "./inicio.css";

export default async function Inicio() {
  const [proyectos, listaLigas, listaDeportistas] = await Promise.all([proyectosPublicados(), ligas(), deportistas()]);
  return (
    <InicioSitio
      proyectos={proyectos}
      destacado={elegirDestacado(proyectos) ?? null}
      ligas={listaLigas}
      deportistas={listaDeportistas}
    />
  );
}
