import "server-only";
import { sql, sqlUno } from "./db";
import { avisarClub, avisarEquipo } from "./avisos";
import * as plantillas from "./plantillas";

/**
 * Trámites entre la entidad y Club +: cambio de la cuenta para transferencias (con aprobación),
 * cotización de cada etapa y acuerdo firmado.
 */

// ───────────────────────── Cambio de alias ─────────────────────────

export interface CambioAlias {
  id: number;
  club_id: number;
  club: string;
  alias: string;
  titular: string;
  cuit: string;
  motivo: string;
  estado: "pendiente" | "aprobado" | "rechazado";
  respuesta: string;
  pidio: string | null;
  creado_el: Date;
  alias_actual: string;
  titular_actual: string;
  cuit_actual: string;
}

const SELECT_CAMBIO = `
  select ca.id, ca.club_id, c.nombre as club, ca.alias, ca.titular, ca.cuit, ca.motivo, ca.estado, ca.respuesta,
    m.nombre as pidio, ca.creado_el, c.alias as alias_actual, c.titular as titular_actual, c.cuit as cuit_actual
  from cambios_alias ca join clubes c on c.id = ca.club_id left join miembros m on m.id = ca.pedido_por`;

/** La entidad pide el cambio. Si ya tenía un pedido sin resolver, el nuevo lo reemplaza. */
export async function pedirCambioAlias(
  clubId: number,
  miembroId: number,
  d: { alias: string; titular: string; cuit: string; motivo: string },
) {
  await sql("delete from cambios_alias where club_id = $1 and estado = 'pendiente'", [clubId]);
  await sql(
    "insert into cambios_alias (club_id, alias, titular, cuit, motivo, pedido_por) values ($1, $2, $3, $4, $5, $6)",
    [clubId, d.alias, d.titular, d.cuit, d.motivo, miembroId],
  );
  const c = await sqlUno<{ nombre: string; alias: string }>("select nombre, alias from clubes where id = $1", [clubId]);
  await avisarEquipo(plantillas.equipoCambioAlias({ entidad: c!.nombre, actual: c!.alias, nuevo: d.alias, clubId }));
}

export async function cambioPendiente(clubId: number) {
  return sqlUno<CambioAlias>(`${SELECT_CAMBIO} where ca.club_id = $1 and ca.estado = 'pendiente' order by ca.id desc limit 1`, [clubId]);
}

/** El último pedido ya resuelto, para que la entidad vea qué pasó con el suyo. */
export async function ultimoCambioResuelto(clubId: number) {
  return sqlUno<CambioAlias>(`${SELECT_CAMBIO} where ca.club_id = $1 and ca.estado <> 'pendiente' order by ca.id desc limit 1`, [clubId]);
}

export async function cambiosPendientes() {
  return sql<CambioAlias>(`${SELECT_CAMBIO} where ca.estado = 'pendiente' order by ca.creado_el`);
}

/** Club + aprueba (y recién ahí cambia la cuenta que ve la gente) o rechaza. */
export async function resolverCambioAlias(id: number, aprobar: boolean, miembroId: number, respuesta: string) {
  const ca = await sqlUno<{ club_id: number; alias: string; titular: string; cuit: string }>(
    `update cambios_alias set estado = $2, respuesta = $3, resuelto_por = $4, resuelto_el = now()
     where id = $1 and estado = 'pendiente' returning club_id, alias, titular, cuit`,
    [id, aprobar ? "aprobado" : "rechazado", respuesta, miembroId],
  );
  if (!ca) return null;
  const antes = await sqlUno<{ nombre: string; alias: string }>("select nombre, alias from clubes where id = $1", [ca.club_id]);
  if (aprobar)
    await sql("update clubes set alias = $2, titular = $3, cuit = $4 where id = $1", [ca.club_id, ca.alias, ca.titular, ca.cuit]);
  await avisarClub(ca.club_id, plantillas.aliasResuelto({ aprobado: aprobar, alias: ca.alias, respuesta }));
  return { clubId: ca.club_id, club: antes!.nombre, anterior: antes!.alias, nuevo: ca.alias };
}

// ───────────────────────── Cotización de una etapa ─────────────────────────

/** Guarda la cotización de una etapa del proyecto. Devuelve false si la etapa no es de ese proyecto. */
export async function guardarCotizacion(proyectoId: number, etapaId: number, archivoId: string | null) {
  const f = await sql("update etapas set cotizacion_id = $3 where id = $2 and proyecto_id = $1 returning id", [
    proyectoId,
    etapaId,
    archivoId,
  ]);
  return f.length > 0;
}

// ───────────────────────── Acuerdo firmado ─────────────────────────

export async function acuerdoDeClub(clubId: number) {
  return sqlUno<{ acuerdo_id: string | null; acuerdo_fecha: string | null }>(
    "select acuerdo_id, acuerdo_fecha::text as acuerdo_fecha from clubes where id = $1",
    [clubId],
  );
}

export async function guardarAcuerdo(clubId: number, archivoId: string | null, fecha: string | null) {
  await sql(
    "update clubes set acuerdo_id = coalesce($2, acuerdo_id), acuerdo_fecha = coalesce($3::date, acuerdo_fecha, current_date) where id = $1",
    [clubId, archivoId, fecha],
  );
}

export async function quitarAcuerdo(clubId: number) {
  await sql("update clubes set acuerdo_id = null, acuerdo_fecha = null where id = $1", [clubId]);
}

/** Entidades con proyectos publicados o en revisión que todavía no tienen el acuerdo cargado. */
export async function clubesSinAcuerdo() {
  return sql<{ id: number; nombre: string }>(
    `select c.id, c.nombre from clubes c
     where c.acuerdo_id is null and exists (select 1 from proyectos p where p.club_id = c.id and p.estado in ('en_revision', 'publicado', 'pausado'))
     order by c.nombre`,
  );
}
