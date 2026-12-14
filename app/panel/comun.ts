import "server-only";
import { proyectosDeClub } from "@/lib/datos";
import { exigirClub } from "@/lib/sesion";

/** Lo que necesita cada pantalla del panel: quién entró, sus proyectos y el que está activo. */
export async function contextoPanel() {
  const miembro = await exigirClub();
  const proyectos = await proyectosDeClub(miembro.clubId);
  // En el piloto cada club tiene un proyecto a la vez: si hay más de uno publicado, el panel muestra el más antiguo.
  // Uno en pausa, o cancelado con una etapa todavía sin rendir, sigue necesitando al club.
  const activo =
    [...proyectos].reverse().find(
      (p) => p.estado === "publicado" || p.estado === "pausado" || (p.estado === "cancelado" && p.etapaEstado !== "rendida" && p.etapaEstado !== "pendiente"),
    ) ?? null;
  return { miembro, proyectos, activo };
}
