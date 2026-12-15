"use server";

import { redirect } from "next/navigation";
import type { Estado } from "@/app/acciones";
import { clubPorId, guardarArchivo, proyectoPorId } from "@/lib/datos";
import { registrar } from "@/lib/control";
import { exigirAdmin, exigirClub, miembroActual } from "@/lib/sesion";
import { guardarAcuerdo, guardarCotizacion, pedirCambioAlias, quitarAcuerdo, resolverCambioAlias } from "@/lib/tramites";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();

// ───────────────────────── Cambio de alias ─────────────────────────

/** La entidad pide cambiar la cuenta donde recibe las transferencias. No cambia nada hasta que Club + aprueba. */
export async function pedirAlias(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  const club = await clubPorId(m.clubId);
  if (!club) return { error: "No encontramos la entidad." };
  const alias = texto(f, "alias").slice(0, 40);
  const titular = texto(f, "titular").slice(0, 100);
  const cuit = texto(f, "cuit").slice(0, 13);
  const motivo = texto(f, "motivo").slice(0, 300);
  if (!/^[a-zA-Z0-9.\-]{6,40}$/.test(alias)) return { error: "El alias tiene entre 6 y 40 letras, números, puntos o guiones, sin espacios." };
  if (!titular) return { error: "Escribí a nombre de quién está la cuenta." };
  if (alias === club.alias && titular === club.titular && cuit === club.cuit) return { error: "Esos son los datos que ya están cargados." };
  if (!motivo) return { error: "Contanos por qué cambia la cuenta. Nos ayuda a aprobarlo rápido." };
  await pedirCambioAlias(club.id, m.id, { alias, titular, cuit, motivo });
  redirect("/panel/club?guardado=alias#cuenta");
}

export async function adminResolverAlias(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const aprobar = texto(f, "decision") === "aprobar";
  const respuesta = texto(f, "respuesta").slice(0, 300);
  if (!aprobar && !respuesta) return { error: "Para rechazarlo escribí el motivo. Le llega a la entidad." };
  const r = await resolverCambioAlias(Number(texto(f, "id")), aprobar, m.id, respuesta);
  if (!r) return { error: "Ese pedido ya estaba resuelto." };
  await registrar(
    m,
    aprobar ? "Aprobó un cambio de alias" : "Rechazó un cambio de alias",
    `${r.club}: ${r.anterior || "sin cargar"} ${aprobar ? "pasó a" : "seguía; pedían"} ${r.nuevo}${respuesta ? `. ${respuesta}` : ""}`,
  );
  redirect(`/admin/clubes/${r.clubId}?ok=${aprobar ? "alias" : "alias-no"}`);
}

// ───────────────────────── Cotización de una etapa ─────────────────────────

/** La entidad (o Club +) adjunta la cotización que respalda el presupuesto de una etapa. */
export async function subirCotizacion(_: Estado, f: FormData): Promise<Estado> {
  const m = await miembroActual();
  if (!m) redirect("/ingresar");
  const p = await proyectoPorId(Number(texto(f, "proyecto")));
  if (!p || (m.rol !== "admin" && p.clubId !== m.clubId)) return { error: "No encontramos el proyecto." };
  let archivoId: string | null;
  try {
    archivoId = await guardarArchivo(f.get("cotizacion"), false);
  } catch (error) {
    return { error: (error as Error).message };
  }
  if (!archivoId) return { error: "Elegí el archivo de la cotización." };
  if (!(await guardarCotizacion(p.id, Number(texto(f, "etapa")), archivoId))) return { error: "No encontramos la etapa." };
  if (m.rol === "admin") await registrar(m, "Cargó la cotización de una etapa", p.titulo);
  redirect(`${m.rol === "admin" ? `/admin/proyectos/${p.id}` : `/panel/proyecto/${p.id}`}?ok=cotizacion#cotizaciones`);
}

// ───────────────────────── Acuerdo firmado ─────────────────────────

export async function adminSubirAcuerdo(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const club = await clubPorId(Number(texto(f, "club")));
  if (!club) return { error: "No encontramos la entidad." };
  const fecha = texto(f, "fecha");
  if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { error: "Revisá la fecha de la firma." };
  let archivoId: string | null;
  try {
    archivoId = await guardarArchivo(f.get("acuerdo"), false);
  } catch (error) {
    return { error: (error as Error).message };
  }
  if (!archivoId) return { error: "Elegí el archivo del acuerdo firmado." };
  await guardarAcuerdo(club.id, archivoId, fecha || null);
  await registrar(m, "Cargó el acuerdo firmado de una entidad", club.nombre);
  redirect(`/admin/clubes/${club.id}?ok=acuerdo#acuerdo`);
}

export async function adminQuitarAcuerdo(f: FormData) {
  const m = await exigirAdmin();
  const club = await clubPorId(Number(texto(f, "club")));
  if (!club) return;
  await quitarAcuerdo(club.id);
  await registrar(m, "Quitó el acuerdo firmado de una entidad", club.nombre);
  redirect(`/admin/clubes/${club.id}?ok=acuerdo-no#acuerdo`);
}
