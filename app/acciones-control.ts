"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import type { Estado } from "@/app/acciones";
import { aportePorId, clubPorId, confirmarAporte, rechazarAporte, registrarPagoEmpresa } from "@/lib/datos";
import { sqlUno, vaciarParaLanzar } from "@/lib/db";
import { hashClave } from "@/lib/claves";
import {
  activarUsuario,
  borrarDatosDePersona,
  borrarMovimientoComision,
  cambiarCompetencia,
  editarDeportista,
  registrarMovimientoComision,
  anularAporte,
  cambiarEstadoProyecto,
  corregirAporte,
  crearUsuarioEquipo,
  editarClubAdmin,
  editarEtapaPendiente,
  editarProyecto,
  extenderPlazo,
  registrar,
  slugDeProyecto,
  suspenderClub,
} from "@/lib/control";
import { enviarCorreo } from "@/lib/correo";
import * as plantillas from "@/lib/plantillas";
import { fechaLarga, pesos } from "@/lib/formato";
import { MODO_DEMO, TIPOS_ENTIDAD } from "@/lib/config";
import { enlaceActivacion } from "@/lib/invitaciones";
import { abrirSesion, exigirAdmin } from "@/lib/sesion";

// Acciones de control del equipo de Club +. Todas dejan una línea en el historial.

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();
const entero = (valor: string) => Number(valor.replace(/[^\d]/g, "")) || 0;
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ───────────────────────── Aportes ─────────────────────────

export async function adminResolverTransferencia(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const aporte = await aportePorId(texto(f, "id"));
  if (!aporte || aporte.estado !== "pendiente") return { error: "Este aporte ya no está por confirmar." };
  const quien = `${aporte.nombre} ${aporte.apellido}`.trim();
  if (texto(f, "decision") === "confirmar") {
    await confirmarAporte(aporte.id, { miembroId: m.id });
    await registrar(m, "Confirmó una transferencia", `${quien}, ${pesos(aporte.monto)}, ${aporte.clubNombre}`);
  } else {
    const motivo = texto(f, "motivo").slice(0, 200);
    if (!motivo) return { error: "Escribí el motivo: se lo mandamos a la persona por correo." };
    await rechazarAporte(aporte.id, m.id, motivo);
    await registrar(m, "Rechazó una transferencia", `${quien}, ${pesos(aporte.monto)}, ${aporte.clubNombre}: ${motivo}`);
  }
  redirect(`/admin/aportes/${aporte.id}?ok=1`);
}

export async function adminAnularAporte(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const aporte = await aportePorId(texto(f, "id"));
  const motivo = texto(f, "motivo").slice(0, 200);
  if (!aporte || aporte.estado !== "confirmado") return { error: "Solo se anula un aporte confirmado." };
  if (!motivo) return { error: "Escribí por qué se anula. Queda en el historial." };
  await anularAporte(aporte.id, motivo);
  await enviarCorreo(
    aporte.email,
    plantillas.aporteAnulado({ nombre: aporte.nombre, monto: aporte.monto, proyecto: aporte.proyectoTitulo, entidad: aporte.clubNombre, motivo }),
  );
  await registrar(m, "Anuló un aporte", `${aporte.nombre} ${aporte.apellido}, ${pesos(aporte.monto)}, ${aporte.clubNombre}: ${motivo}`);
  redirect(`/admin/aportes/${aporte.id}?ok=1`);
}

export async function adminCorregirAporte(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const aporte = await aportePorId(texto(f, "id"));
  const nombre = texto(f, "nombre").slice(0, 60);
  if (!aporte) return { error: "No encontramos el aporte." };
  if (!nombre) return { error: "El nombre no puede quedar vacío." };
  await corregirAporte(aporte.id, { nombre, apellido: texto(f, "apellido").slice(0, 60), anonimo: f.get("anonimo") === "on" });
  await registrar(m, "Corrigió los datos de un aporte", `${aporte.nombre} ${aporte.apellido} (${aporte.id.slice(0, 8)})`);
  redirect(`/admin/aportes/${aporte.id}?ok=1`);
}

// ───────────────────────── Proyectos ─────────────────────────

export async function adminEditarProyecto(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const id = Number(texto(f, "id"));
  const titulo = texto(f, "titulo").slice(0, 80);
  const necesidad = texto(f, "necesidad").replace(/\.$/, "").slice(0, 50);
  if (!(await slugDeProyecto(id))) return { error: "No encontramos el proyecto." };
  if (!titulo || !necesidad) return { error: "El nombre y la frase no pueden quedar vacíos." };
  const ids = f.getAll("etapa_id").map(Number);
  const titulos = f.getAll("etapa_titulo").map(String);
  const presupuestos = f.getAll("etapa_presupuesto").map((x) => entero(String(x)));
  if (ids.some((_, i) => !titulos[i]?.trim() || presupuestos[i] < 10000))
    return { error: "Cada etapa necesita qué se compra y un presupuesto de al menos $10.000." };
  await editarProyecto(id, { titulo, necesidad, descripcion: texto(f, "descripcion").slice(0, 600) });
  for (const [i, etapaId] of ids.entries()) await editarEtapaPendiente(id, etapaId, titulos[i].trim().slice(0, 60), presupuestos[i]);
  await registrar(m, "Editó un proyecto", titulo);
  redirect(`/admin/proyectos/${id}?ok=1`);
}

export async function adminEstadoProyecto(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const id = Number(texto(f, "id"));
  const a = texto(f, "a");
  const motivo = texto(f, "motivo").slice(0, 300);
  if (a !== "pausado" && a !== "publicado" && a !== "cancelado") return { error: "Acción no válida." };
  if (a !== "publicado" && !motivo) return { error: "Escribí el motivo. Lo ve el club y se muestra en la página del proyecto." };
  if (!(await cambiarEstadoProyecto(id, a, motivo))) return { error: "El proyecto no está en un estado que permita ese cambio." };
  const nombres = { pausado: "Pausó un proyecto", publicado: "Reanudó un proyecto", cancelado: "Canceló un proyecto" };
  await registrar(m, nombres[a], `${texto(f, "titulo")}${motivo ? `: ${motivo}` : ""}`);
  redirect(`/admin/proyectos/${id}?ok=1`);
}

export async function adminExtenderPlazo(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const id = Number(texto(f, "id"));
  const dias = Number(texto(f, "dias"));
  if (!Number.isInteger(dias) || dias < 1 || dias > 15) return { error: "Se puede extender entre 1 y 15 días." };
  const fecha = await extenderPlazo(id, dias);
  if (!fecha) return { error: "Solo se extiende una vez, y si la etapa ya lleva al menos el 70% de la meta." };
  await registrar(m, "Extendió el plazo de una etapa", `${texto(f, "titulo")}: ${dias} días, hasta el ${fechaLarga(fecha)}`);
  redirect(`/admin/proyectos/${id}?ok=1`);
}

// ───────────────────────── Clubes, usuarios y equipo ─────────────────────────

export async function adminEditarClub(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const club = await clubPorId(Number(texto(f, "club")));
  const nombre = texto(f, "nombre").slice(0, 80);
  if (!club) return { error: "No encontramos la entidad." };
  if (!nombre) return { error: "El nombre no puede quedar vacío." };
  const alias = texto(f, "alias").slice(0, 40);
  await editarClubAdmin(club.id, {
    nombre,
    ligaId: Number(texto(f, "liga")) || null,
    barrio: texto(f, "barrio").slice(0, 60),
    ciudad: texto(f, "ciudad").slice(0, 60),
    alias,
    titular: texto(f, "titular").slice(0, 100),
    cuit: texto(f, "cuit").slice(0, 13),
  });
  await registrar(m, "Editó la ficha de una entidad", `${nombre}${alias !== club.alias ? `. Alias: ${club.alias || "sin cargar"} pasó a ${alias || "sin cargar"}` : ""}`);
  redirect(`/admin/clubes/${club.id}?ok=ficha`);
}

export async function adminSuspenderClub(f: FormData) {
  const m = await exigirAdmin();
  const club = await clubPorId(Number(texto(f, "club")));
  if (!club) redirect("/admin/clubes");
  const suspender = texto(f, "suspender") === "1";
  await suspenderClub(club.id, suspender);
  await registrar(m, suspender ? "Suspendió una entidad" : "Reactivó una entidad", club.nombre);
  redirect(`/admin/clubes/${club.id}?ok=${suspender ? "suspendido" : "reactivado"}`);
}

export async function adminActivarUsuario(f: FormData) {
  const m = await exigirAdmin();
  const id = Number(texto(f, "id"));
  const activo = texto(f, "activo") === "1";
  // Nadie se quita el acceso a sí mismo: evita dejar el panel sin equipo.
  if (id !== m.id) {
    const u = await activarUsuario(id, activo);
    if (u) await registrar(m, activo ? "Devolvió el acceso a un usuario" : "Quitó el acceso a un usuario", `${u.nombre} (${u.email})`);
  }
  redirect(texto(f, "volver") === "equipo" ? "/admin/equipo" : "/admin/clubes");
}

export async function adminInvitarEquipo(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const nombre = texto(f, "nombre").slice(0, 80);
  const email = texto(f, "email").toLowerCase().slice(0, 120);
  if (!nombre) return { error: "Escribí el nombre de la persona." };
  if (!CORREO_VALIDO.test(email)) return { error: "Revisá el correo electrónico." };
  const id = await crearUsuarioEquipo(nombre, email);
  if (!id) return { error: "Ya hay un usuario con ese correo." };
  await enviarCorreo(email, plantillas.invitacionEquipo({ nombre, quien: m.nombre, enlace: enlaceActivacion(id) }));
  await registrar(m, "Sumó a una persona al equipo", `${nombre} (${email})`);
  redirect("/admin/equipo?ok=1");
}

// ───────────────────────── Lanzamiento ─────────────────────────

/** Paso a real: borra todo lo que hay (los datos de ejemplo) y crea el primer usuario del equipo. No se puede deshacer. */
export async function adminVaciarParaLanzar(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const nombre = texto(f, "nombre").slice(0, 80);
  const email = texto(f, "email").toLowerCase().slice(0, 120);
  const clave = String(f.get("clave") ?? "");
  // Solo mientras el sitio sigue en demo o conserva los usuarios de ejemplo: nunca sobre datos reales.
  const ejemplos = await sqlUno<{ n: number }>("select count(*)::int as n from miembros where email like '%@clubmas.demo'");
  if (!MODO_DEMO && !ejemplos?.n) return { error: "El sitio ya no tiene datos de ejemplo: no hay nada para borrar." };
  if (!nombre) return { error: "Escribí tu nombre." };
  if (!CORREO_VALIDO.test(email) || email.endsWith("@clubmas.demo")) return { error: "Escribí tu correo real." };
  if (clave.length < 10) return { error: "La clave tiene que tener 10 caracteres o más." };
  if (clave !== String(f.get("clave2") ?? "")) return { error: "Las dos claves no coinciden." };
  // En la demo cualquiera entra al panel sin clave: este paso pide además una clave que solo está en Vercel.
  const esperada = Buffer.from(process.env.LANZAMIENTO_CLAVE ?? "");
  const recibida = Buffer.from(String(f.get("clave_lanzamiento") ?? ""));
  if (esperada.length < 12) return { error: "Falta cargar LANZAMIENTO_CLAVE en Vercel (12 caracteres o más)." };
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) {
    await registrar(m, "Intentó borrar los datos de ejemplo con una clave de lanzamiento equivocada");
    return { error: "La clave de lanzamiento no coincide con la que está cargada en Vercel." };
  }
  if (texto(f, "confirmar") !== "BORRAR TODO") return { error: "Para confirmar, escribí BORRAR TODO, en mayúsculas." };

  const id = await vaciarParaLanzar({ nombre, email, claveHash: hashClave(clave) });
  await abrirSesion(id);
  await registrar({ id, nombre }, "Borró los datos de ejemplo y creó el primer usuario del equipo", `Lo hizo desde la sesión de ${m.email}`);
  redirect("/admin/lanzamiento?ok=1");
}

// ───────────────────────── Comisiones ─────────────────────────

export async function adminMovimientoComision(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const club = await clubPorId(Number(texto(f, "club")));
  const tipo = texto(f, "tipo") === "cobro" ? "cobro" : "factura";
  const monto = Number(texto(f, "monto").replace(/[^\d]/g, "")) || 0;
  const fecha = texto(f, "fecha");
  if (!club) return { error: "Elegí la entidad." };
  if (monto <= 0) return { error: "Completá el monto." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { error: "Completá la fecha." };
  const nota = texto(f, "nota").slice(0, 200);
  await registrarMovimientoComision({ clubId: club.id, tipo, monto, nota, fecha, miembroId: m.id });
  await registrar(m, tipo === "cobro" ? "Registró un cobro de comisión" : "Registró una factura de comisión", `${club.nombre}: ${pesos(monto)}${nota ? `, ${nota}` : ""}`);
  redirect("/admin/comisiones?ok=1");
}

export async function adminBorrarMovimientoComision(f: FormData) {
  const m = await exigirAdmin();
  const b = await borrarMovimientoComision(Number(texto(f, "id")));
  if (b) await registrar(m, "Borró un movimiento de comisión", `${b.club}: ${b.tipo} de ${pesos(b.monto)}`);
  redirect("/admin/comisiones");
}

// ───────────────────────── Deportistas independientes ─────────────────────────

export async function adminEditarDeportista(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const club = await clubPorId(Number(texto(f, "club")));
  if (!club) return { error: "No encontramos la entidad." };
  const tipo = texto(f, "tipo");
  if (!(tipo in TIPOS_ENTIDAD)) return { error: "Elegí el tipo de entidad." };
  const identidad = f.get("identidad") === "on";
  const menor = f.get("menor") === "on";
  const tutor = texto(f, "tutor").slice(0, 120);
  if (menor && !tutor) return { error: "Si hay un menor de edad, completá el nombre y DNI del tutor a cargo." };
  await editarDeportista(club.id, {
    tipo,
    disciplina: texto(f, "disciplina").slice(0, 60),
    avalEntidad: texto(f, "aval_entidad").slice(0, 100),
    avalContacto: texto(f, "aval_contacto").slice(0, 120),
    identidadVerificada: identidad,
    menor,
    tutor,
  });
  const cambios = [
    tipo !== club.tipo ? `tipo: ${TIPOS_ENTIDAD[tipo as keyof typeof TIPOS_ENTIDAD]}` : "",
    identidad !== club.identidadVerificada ? (identidad ? "identidad verificada" : "identidad sin verificar") : "",
  ].filter(Boolean);
  await registrar(m, "Editó los datos de deportista", `${club.nombre}${cambios.length ? `: ${cambios.join(", ")}` : ""}`);
  redirect(`/admin/clubes/${club.id}?ok=deportista`);
}

/** El torneo no se hizo o el deportista no viajó: lo recaudado pasa a su próxima competencia. */
export async function adminCambiarCompetencia(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const id = Number(texto(f, "id"));
  const competencia = texto(f, "competencia").slice(0, 100);
  const fecha = texto(f, "fecha");
  const nota = texto(f, "nota").slice(0, 300);
  if (!competencia) return { error: "Escribí cuál es la próxima competencia." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { error: "Completá la fecha de la próxima competencia." };
  if (!nota) return { error: "Contá qué pasó: se publica en la página del proyecto y se manda a quienes aportaron." };
  const p = await cambiarCompetencia(id, { competencia, fecha, lugar: texto(f, "lugar").slice(0, 80), nota });
  if (!p) return { error: "No encontramos el proyecto." };
  await registrar(m, "Pasó un proyecto a otra competencia", `${p.titulo}: de ${p.anterior || "sin cargar"} a ${competencia}. ${nota}`);
  redirect(`/admin/proyectos/${id}?ok=1`);
}

// ───────────────────────── Empresas, invitaciones y datos personales ─────────────────────────

export async function adminPagoEmpresa(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const monto = entero(texto(f, "monto"));
  if (monto <= 0) return { error: "Completá cuánto transfirió la empresa." };
  const error = await registrarPagoEmpresa(Number(texto(f, "id")), monto, m.id);
  if (error) return { error };
  await registrar(m, "Registró el pago de una empresa", `${texto(f, "nombre")}: ${pesos(monto)}`);
  redirect("/admin/empresas?ok=pago");
}

export async function adminReenviarInvitacion(f: FormData) {
  const m = await exigirAdmin();
  const u = await sqlUno<{ id: number; nombre: string; email: string }>(
    "select id, nombre, email from miembros where id = $1 and clave_hash is null and activo",
    [Number(texto(f, "id"))],
  );
  if (u) {
    await enviarCorreo(u.email, plantillas.invitacionReenviada({ nombre: u.nombre, enlace: enlaceActivacion(u.id) }));
    await registrar(m, "Reenvió una invitación", `${u.nombre}, ${u.email}`);
  }
  redirect(`/admin/clubes?ok=reenviada`);
}

export async function adminBorrarDatos(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const email = texto(f, "email").toLowerCase();
  if (!CORREO_VALIDO.test(email)) return { error: "Revisá el correo electrónico." };
  if (f.get("entiendo") !== "on") return { error: "Marcá la casilla: el borrado no se puede deshacer." };
  const n = await borrarDatosDePersona(email);
  // En el historial no queda el correo: solo que se hizo y cuántos aportes tocó.
  await registrar(m, "Borró los datos personales de una persona", `${n} aporte${n === 1 ? "" : "s"} quedaron sin nombre, DNI ni correo`);
  redirect(`/admin/datos?borrado=${n}`);
}
