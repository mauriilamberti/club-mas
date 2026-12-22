import "server-only";
import { sql, sqlUno } from "./db";
import { enviarCorreo } from "./correo";
import * as plantillas from "./plantillas";
import { COMISION, MINIMO_PARA_EXTENDER, metaDesdePresupuesto } from "./config";

/**
 * Acciones de control del equipo de Club +: lo que corrige o deshace algo que ya pasó.
 * Cada una deja una línea en el historial.
 */

// ───────────────────────── Historial ─────────────────────────

export async function registrar(m: { id: number; nombre: string }, accion: string, detalle = "") {
  await sql("insert into historial (miembro_id, quien, accion, detalle) values ($1, $2, $3, $4)", [
    m.id,
    m.nombre,
    accion,
    detalle.slice(0, 400),
  ]);
}

export async function historial(limite = 200) {
  return sql<{ id: number; quien: string; accion: string; detalle: string; creado_el: Date }>(
    "select id, quien, accion, detalle, creado_el from historial order by id desc limit $1",
    [limite],
  );
}

// ───────────────────────── Aportes ─────────────────────────

/**
 * Anula un aporte confirmado: deja de contar en la barra. Si la etapa figuraba completa
 * solo por ese aporte y todavía no se rindió, vuelve a estar en curso.
 */
export async function anularAporte(id: string, motivo: string) {
  const f = await sqlUno<{ etapa_id: number }>(
    "update aportes set estado = 'anulado', motivo = $2 where id = $1 and estado = 'confirmado' returning etapa_id",
    [id, motivo],
  );
  if (!f) return false;
  await sql(
    `update etapas e set estado = 'en_curso'
     where e.id = $1 and e.estado = 'completa'
       and not exists (select 1 from rendiciones r where r.etapa_id = e.id)
       and e.arrastre + coalesce((select sum(monto) from aportes where etapa_id = e.id and estado = 'confirmado'), 0) < e.meta`,
    [f.etapa_id],
  );
  return true;
}

export async function corregirAporte(id: string, d: { nombre: string; apellido: string; anonimo: boolean }) {
  await sql("update aportes set nombre = $2, apellido = $3, anonimo = $4 where id = $1", [id, d.nombre, d.apellido, d.anonimo]);
}

// ───────────────────────── Proyectos ─────────────────────────

export interface ProyectoAdmin {
  id: number;
  slug: string;
  titulo: string;
  estado: string;
  club: string;
  etapa: number | null;
  etapas: number;
  recaudado: number;
  creado_el: Date;
}

export async function proyectosTodos() {
  return sql<ProyectoAdmin>(
    `select p.id, p.slug, p.titulo, p.estado, c.nombre as club, p.creado_el,
       (select min(e.numero) from etapas e where e.proyecto_id = p.id and e.estado in ('en_curso', 'completa'))::int as etapa,
       (select count(*) from etapas e where e.proyecto_id = p.id)::int as etapas,
       (select coalesce(sum(a.monto), 0) from aportes a join etapas e on e.id = a.etapa_id
          where e.proyecto_id = p.id and a.estado = 'confirmado')::int as recaudado
     from proyectos p join clubes c on c.id = p.club_id order by p.creado_el desc`,
  );
}

export async function slugDeProyecto(id: number) {
  return (await sqlUno<{ slug: string }>("select slug from proyectos where id = $1", [id]))?.slug ?? null;
}

export async function editarProyecto(id: number, d: { titulo: string; necesidad: string; descripcion: string }) {
  await sql("update proyectos set titulo = $2, necesidad = $3, descripcion = $4 where id = $1", [
    id,
    d.titulo,
    d.necesidad,
    d.descripcion,
  ]);
}

/** Solo se tocan las etapas que todavía no abrieron: la meta de una etapa en curso no cambia. */
export async function editarEtapaPendiente(proyectoId: number, etapaId: number, titulo: string, presupuesto: number) {
  await sql(
    "update etapas set titulo = $3, presupuesto = $4, meta = $5 where id = $2 and proyecto_id = $1 and estado = 'pendiente'",
    [proyectoId, etapaId, titulo, presupuesto, metaDesdePresupuesto(presupuesto)],
  );
}

async function avisarAlClub(proyectoId: number, correo: plantillas.Correo) {
  const usuarios = await sql<{ email: string }>(
    `select m.email from miembros m join proyectos p on p.club_id = m.club_id
     where p.id = $1 and m.rol = 'club' and m.activo`,
    [proyectoId],
  );
  for (const u of usuarios) await enviarCorreo(u.email, correo);
}

function aportantesDeProyecto(proyectoId: number) {
  return sql<{ email: string }>(
    `select distinct a.email from aportes a join etapas e on e.id = a.etapa_id
     where e.proyecto_id = $1 and a.estado = 'confirmado' and a.email <> ''`,
    [proyectoId],
  );
}

/** publicado → pausado, pausado → publicado, publicado o pausado → cancelado. */
export async function cambiarEstadoProyecto(id: number, a: "pausado" | "publicado" | "cancelado", motivo: string) {
  const desde = a === "pausado" ? ["publicado"] : a === "publicado" ? ["pausado"] : ["publicado", "pausado"];
  const p = await sqlUno<{ titulo: string }>(
    `update proyectos set estado = $2, observaciones = $3 where id = $1 and estado in (${desde.map((e) => `'${e}'`).join(", ")}) returning titulo`,
    [id, a, a === "publicado" ? "" : motivo],
  );
  if (!p) return false;
  await avisarAlClub(id, plantillas.estadoProyecto({ proyecto: p.titulo, estado: a, motivo }));
  // Quienes ya aportaron tienen que enterarse de que el proyecto no sigue.
  if (a === "cancelado") {
    const d = await sqlUno<{ slug: string; club: string }>(
      "select p.slug, c.nombre as club from proyectos p join clubes c on c.id = p.club_id where p.id = $1",
      [id],
    );
    for (const ap of await aportantesDeProyecto(id))
      await enviarCorreo(ap.email, plantillas.proyectoCanceladoAportante({ entidad: d!.club, proyecto: p.titulo, motivo, slug: d!.slug }));
  }
  return true;
}

/** Extiende el plazo de la etapa en curso. Una sola vez por etapa. */
export async function extenderPlazo(proyectoId: number, dias: number) {
  const f = await sqlUno<{ fecha: string; titulo: string }>(
    `update etapas set fecha_limite = greatest(fecha_limite, current_date) + $2::int, extendida = true
     where proyecto_id = $1 and estado = 'en_curso' and not extendida
       and arrastre + coalesce((select sum(monto) from aportes where etapa_id = etapas.id and estado = 'confirmado'), 0) >= meta * ${MINIMO_PARA_EXTENDER}
     returning fecha_limite::text as fecha, (select titulo from proyectos where id = $1) as titulo`,
    [proyectoId, dias],
  );
  if (f) await avisarAlClub(proyectoId, plantillas.plazoExtendido({ proyecto: f.titulo, dias, fecha: f.fecha }));
  return f?.fecha ?? null;
}

export async function avisarDevolucion(proyectoId: number, titulo: string, observaciones: string) {
  await avisarAlClub(proyectoId, plantillas.proyectoDevuelto({ proyecto: titulo, observaciones }));
}

// ───────────────────────── Rendiciones ─────────────────────────

export async function devolverRendicion(rendicionId: number, observaciones: string) {
  const r = await sqlUno<{ proyecto_id: number; titulo: string; numero: number }>(
    `update rendiciones r set estado = 'devuelta', observaciones = $2
     from etapas e join proyectos p on p.id = e.proyecto_id
     where r.id = $1 and r.estado = 'en_revision' and e.id = r.etapa_id
     returning p.id as proyecto_id, p.titulo, e.numero`,
    [rendicionId, observaciones],
  );
  if (!r) return null;
  await avisarAlClub(r.proyecto_id, plantillas.rendicionDevuelta({ proyecto: r.titulo, numero: r.numero, observaciones }));
  return r;
}

// ───────────────────────── Clubes y usuarios ─────────────────────────

export async function editarClubAdmin(
  id: number,
  d: { nombre: string; ligaId: number | null; barrio: string; ciudad: string; alias: string; titular: string; cuit: string },
) {
  await sql(
    "update clubes set nombre = $2, liga_id = $3, barrio = $4, ciudad = $5, alias = $6, titular = $7, cuit = $8 where id = $1",
    [id, d.nombre, d.ligaId, d.barrio, d.ciudad, d.alias, d.titular, d.cuit],
  );
}

/** Datos propios de un deportista independiente: disciplina, aval, identidad y tutor. */
export async function editarDeportista(
  id: number,
  d: { tipo: string; disciplina: string; avalEntidad: string; avalContacto: string; identidadVerificada: boolean; menor: boolean; tutor: string },
) {
  await sql(
    `update clubes set tipo = $2, disciplina = $3, aval_entidad = $4, aval_contacto = $5,
       identidad_verificada = $6, menor = $7, tutor = $8 where id = $1`,
    [id, d.tipo, d.disciplina, d.avalEntidad, d.avalContacto, d.identidadVerificada, d.menor, d.tutor],
  );
}

/**
 * El torneo no se hizo o el deportista no viajó: la plata pasa a su próxima competencia.
 * Queda a la vista en la página del proyecto y se avisa a quienes aportaron.
 */
export async function cambiarCompetencia(
  proyectoId: number,
  d: { competencia: string; fecha: string | null; lugar: string; nota: string },
) {
  const p = await sqlUno<{ titulo: string; slug: string; anterior: string; club: string }>(
    `with antes as (select competencia from proyectos where id = $1)
     update proyectos p set competencia = $2, competencia_fecha = $3::date, competencia_lugar = $4, competencia_nota = $5
     from clubes c, antes
     where p.id = $1 and c.id = p.club_id
     returning p.titulo, p.slug, antes.competencia as anterior, c.nombre as club`,
    [proyectoId, d.competencia, d.fecha, d.lugar, d.nota],
  );
  if (!p) return null;
  for (const a of await aportantesDeProyecto(proyectoId))
    await enviarCorreo(
      a.email,
      plantillas.cambioCompetencia({
        entidad: p.club,
        proyecto: p.titulo,
        anterior: p.anterior,
        competencia: d.competencia,
        lugar: d.lugar,
        nota: d.nota,
        slug: p.slug,
      }),
    );
  return p;
}

export async function suspenderClub(id: number, suspendido: boolean) {
  await sql("update clubes set suspendido = $2 where id = $1", [id, suspendido]);
}

export async function activarUsuario(id: number, activo: boolean) {
  return sqlUno<{ nombre: string; email: string }>(
    "update miembros set activo = $2 where id = $1 returning nombre, email",
    [id, activo],
  );
}

export interface UsuarioEquipo {
  id: number;
  nombre: string;
  email: string;
  conClave: boolean;
  activo: boolean;
}

export async function equipo() {
  return sql<UsuarioEquipo>(
    `select id, nombre, email, (clave_hash is not null) as "conClave", activo from miembros where rol = 'admin' order by id`,
  );
}

export async function crearUsuarioEquipo(nombre: string, email: string) {
  if (await sqlUno("select 1 as si from miembros where email = $1", [email])) return null;
  const fila = await sqlUno<{ id: number }>(
    "insert into miembros (email, nombre, rol) values ($1, $2, 'admin') returning id",
    [email, nombre],
  );
  return fila!.id;
}

export async function miembroParaRecuperar(email: string) {
  return sqlUno<{ id: number; nombre: string; clave_hash: string | null }>(
    "select id, nombre, clave_hash from miembros where email = $1 and activo",
    [email],
  );
}

export async function claveActual(miembroId: number) {
  return sqlUno<{ clave_hash: string | null; rol: string }>("select clave_hash, rol from miembros where id = $1 and activo", [miembroId]);
}

export async function cambiarClave(miembroId: number, claveHash: string) {
  await sql("update miembros set clave_hash = $2 where id = $1", [miembroId, claveHash]);
}


// ───────────────────────── Comisiones ─────────────────────────

export interface CuentaComision {
  clubId: number;
  club: string;
  /** Comisión de etapas con rendición aprobada: ya se puede facturar. */
  devengada: number;
  /** Comisión estimada de etapas que todavía no se rindieron. */
  enCurso: number;
  facturado: number;
  /** Lo cobrado: los pagos anotados a mano más lo que Mercado Pago ya separó en cada aporte. */
  cobrado: number;
  /** La parte de lo cobrado que llegó sola por Mercado Pago. */
  cobradoMp: number;
}

/** Cuenta de comisiones por club: lo que corresponde, lo facturado y lo cobrado. */
export async function cuentasComision() {
  return sql<CuentaComision>(
    `select c.id as "clubId", c.nombre as club,
       coalesce((select round(sum(a.monto) * ${COMISION}) from aportes a join etapas e on e.id = a.etapa_id
          join proyectos p on p.id = e.proyecto_id
          where p.club_id = c.id and a.estado = 'confirmado' and e.estado = 'rendida'), 0)::int as devengada,
       coalesce((select round(sum(a.monto) * ${COMISION}) from aportes a join etapas e on e.id = a.etapa_id
          join proyectos p on p.id = e.proyecto_id
          where p.club_id = c.id and a.estado = 'confirmado' and e.estado <> 'rendida'), 0)::int as "enCurso",
       coalesce((select sum(monto) from movimientos_comision m where m.club_id = c.id and m.tipo = 'factura'), 0)::int as facturado,
       (coalesce((select sum(monto) from movimientos_comision m where m.club_id = c.id and m.tipo = 'cobro'), 0)
          + coalesce((select sum(a.comision_cobrada) from aportes a join etapas e on e.id = a.etapa_id
              join proyectos p on p.id = e.proyecto_id where p.club_id = c.id and a.estado = 'confirmado'), 0))::int as cobrado,
       coalesce((select sum(a.comision_cobrada) from aportes a join etapas e on e.id = a.etapa_id
          join proyectos p on p.id = e.proyecto_id where p.club_id = c.id and a.estado = 'confirmado'), 0)::int as "cobradoMp"
     from clubes c order by c.nombre`,
  );
}

export async function movimientosComision(limite = 50) {
  return sql<{ id: number; club: string; tipo: "factura" | "cobro"; monto: number; nota: string; fecha: string; quien: string | null }>(
    `select m.id, c.nombre as club, m.tipo, m.monto, m.nota, m.fecha::text as fecha, mi.nombre as quien
     from movimientos_comision m join clubes c on c.id = m.club_id left join miembros mi on mi.id = m.creado_por
     order by m.fecha desc, m.id desc limit $1`,
    [limite],
  );
}

export async function registrarMovimientoComision(d: {
  clubId: number;
  tipo: "factura" | "cobro";
  monto: number;
  nota: string;
  fecha: string;
  miembroId: number;
}) {
  await sql(
    "insert into movimientos_comision (club_id, tipo, monto, nota, fecha, creado_por) values ($1, $2, $3, $4, $5::date, $6)",
    [d.clubId, d.tipo, d.monto, d.nota, d.fecha, d.miembroId],
  );
}

export async function borrarMovimientoComision(id: number) {
  const f = await sql<{ club: string; tipo: string; monto: number }>(
    `delete from movimientos_comision m using clubes c where m.id = $1 and c.id = m.club_id returning c.nombre as club, m.tipo, m.monto`,
    [id],
  );
  return f[0] ?? null;
}

// ───────────────────────── Datos personales ─────────────────────────

export interface DatosDePersona {
  aportes: number;
  confirmados: number;
  total: number;
  nombres: string[];
  socio: number | null;
  correos: number;
  baja: boolean;
}

/** Todo lo que el sitio guarda de una persona, buscando por su correo. */
export async function datosDePersona(email: string): Promise<DatosDePersona> {
  const e = email.trim().toLowerCase();
  const a = await sqlUno<{ aportes: number; confirmados: number; total: number; nombres: string[] | null }>(
    `select count(*)::int as aportes, (count(*) filter (where estado = 'confirmado'))::int as confirmados,
       coalesce(sum(monto) filter (where estado = 'confirmado'), 0)::int as total,
       array_agg(distinct trim(nombre || ' ' || apellido)) as nombres
     from aportes where lower(email) = $1`,
    [e],
  );
  const socio = await sqlUno<{ id: number }>("select id from socios where email = $1", [e]);
  const correos = await sqlUno<{ n: number }>("select count(*)::int as n from correos where lower(para) = $1", [e]);
  const baja = await sqlUno("select 1 as si from bajas_correo where email = $1", [e]);
  return {
    aportes: a?.aportes ?? 0,
    confirmados: a?.confirmados ?? 0,
    total: a?.total ?? 0,
    nombres: a?.nombres ?? [],
    socio: socio?.id ?? null,
    correos: correos?.n ?? 0,
    baja: Boolean(baja),
  };
}

/**
 * Borra los datos personales de una persona. Los aportes quedan, porque son parte de las cuentas
 * del proyecto, pero sin nombre, DNI ni correo. No se puede deshacer.
 */
export async function borrarDatosDePersona(email: string) {
  const e = email.trim().toLowerCase();
  // Los comprobantes de transferencia tienen datos de su cuenta: se sueltan del aporte y se borran.
  const comprobantes = await sql<{ comprobante_id: string }>(
    "select comprobante_id from aportes where lower(email) = $1 and comprobante_id is not null",
    [e],
  );
  const aportes = await sql(
    `update aportes set nombre = 'Aporte', apellido = 'anónimo', dni = '', email = '', anonimo = true, comprobante_id = null
     where lower(email) = $1 returning id`,
    [e],
  );
  for (const c of comprobantes) await sql("delete from archivos where id = $1 and not publico", [c.comprobante_id]);
  await sql("delete from socios where email = $1", [e]);
  await sql("delete from correos where lower(para) = $1", [e]);
  // Lo que dejó en los formularios: la consulta de Servicios se borra; de una propuesta de empresa
  // queda el monto y el nombre público, sin la persona de contacto.
  await sql("delete from consultas_servicio where lower(email) = $1", [e]);
  await sql("update propuestas_empresa set contacto = '', email = '', telefono = '' where lower(email) = $1", [e]);
  await sql("delete from intentos where clave = $1", [e]);
  await sql("delete from aportes where estado = 'iniciado' and email = '' and nombre = 'Aporte' and apellido = 'anónimo'");
  return aportes.length;
}
