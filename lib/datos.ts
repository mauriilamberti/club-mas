import "server-only";
import { sql, sqlUno } from "./db";
import { enviarCorreo } from "./correo";
import { COMISION, DIAS_POR_ETAPA, metaDesdePresupuesto, urlBase } from "./config";
import { pesos, slugificar } from "./formato";

// ───────────────────────── Tipos ─────────────────────────

export interface Proyecto {
  id: number;
  slug: string;
  titulo: string;
  necesidad: string;
  descripcion: string;
  escena: string;
  estado: "borrador" | "en_revision" | "publicado" | "finalizado";
  clubId: number;
  clubSlug: string;
  clubNombre: string;
  clubEscudoId: string | null;
  /** Etapa que se muestra: la que está en curso, o la última si ya terminó todo. */
  etapaId: number;
  etapaNumero: number;
  etapaTitulo: string;
  etapaEstado: "pendiente" | "en_curso" | "completa" | "rendida";
  etapasTotal: number;
  meta: number;
  /** Aportes confirmados de la etapa más el sobrante de la anterior. */
  recaudado: number;
  aportes: number;
  fechaLimite: string | null;
  /** Días que quedan para que venza la etapa (0 = vence hoy). */
  diasRestantes: number | null;
  // Calculados
  pct: number;
  falta: number;
  completa: boolean;
  vencida: boolean;
  /** Se puede aportar ahora. */
  abierta: boolean;
}

export interface Etapa {
  id: number;
  numero: number;
  titulo: string;
  presupuesto: number;
  meta: number;
  arrastre: number;
  estado: Proyecto["etapaEstado"];
  fechaLimite: string | null;
  recaudado: number;
  rendicion: "en_revision" | "aprobada" | null;
}

export interface Aporte {
  id: string;
  etapaId: number;
  monto: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  anonimo: boolean;
  aportante: "persona" | "empresa";
  medio: "mercadopago" | "transferencia" | "efectivo";
  estado: "iniciado" | "pendiente" | "confirmado" | "rechazado";
  comprobanteId: string | null;
  creadoEl: Date;
  cargadoPor: string | null;
  resueltoPor: string | null;
  proyectoSlug: string;
  proyectoTitulo: string;
  clubId: number;
  clubNombre: string;
}

export interface Club {
  id: number;
  slug: string;
  nombre: string;
  barrio: string;
  ciudad: string;
  historia: string;
  conduccion: string;
  actividades: string;
  escudoId: string | null;
  alias: string;
  titular: string;
  cuit: string;
  ligaNombre: string | null;
  ligaSlug: string | null;
}

export interface Rendicion {
  id: number;
  etapaId: number;
  proveedor: string;
  montoGastado: number;
  fechaCompra: string;
  texto: string;
  facturaId: string | null;
  fotoAntesId: string | null;
  fotoDespuesId: string | null;
  recaudado: number;
  sobrante: number;
  estado: "en_revision" | "aprobada";
  revisadaEl: Date | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type F = Record<string, any>;

// ───────────────────────── Proyectos ─────────────────────────

const SELECT_PROYECTO = `
  select p.id, p.slug, p.titulo, p.necesidad, p.descripcion, p.escena, p.estado,
    c.id as club_id, c.slug as club_slug, c.nombre as club_nombre, c.escudo_id as club_escudo_id,
    e.id as etapa_id, e.numero as etapa_numero, e.titulo as etapa_titulo, e.estado as etapa_estado,
    e.meta, e.fecha_limite::text as fecha_limite,
    (e.fecha_limite < current_date) as vencida,
    (e.fecha_limite - current_date)::int as dias_restantes,
    (select count(*) from etapas x where x.proyecto_id = p.id)::int as etapas_total,
    (e.arrastre + coalesce((select sum(a.monto) from aportes a
       where a.etapa_id = e.id and a.estado = 'confirmado'), 0))::int as recaudado,
    (select count(*) from aportes a where a.etapa_id = e.id and a.estado = 'confirmado')::int as aportes
  from proyectos p
  join clubes c on c.id = p.club_id
  join lateral (
    select * from etapas e where e.proyecto_id = p.id
    order by (e.estado = 'rendida'), case when e.estado = 'rendida' then -e.numero else e.numero end
    limit 1
  ) e on true`;

function aProyecto(f: F): Proyecto {
  const meta = Number(f.meta);
  const recaudado = Number(f.recaudado);
  const completa = f.etapa_estado === "completa" || f.etapa_estado === "rendida" || recaudado >= meta;
  const vencida = Boolean(f.vencida);
  return {
    id: f.id,
    slug: f.slug,
    titulo: f.titulo,
    necesidad: f.necesidad,
    descripcion: f.descripcion,
    escena: f.escena,
    estado: f.estado,
    clubId: f.club_id,
    clubSlug: f.club_slug,
    clubNombre: f.club_nombre,
    clubEscudoId: f.club_escudo_id,
    etapaId: f.etapa_id,
    etapaNumero: f.etapa_numero,
    etapaTitulo: f.etapa_titulo,
    etapaEstado: f.etapa_estado,
    etapasTotal: f.etapas_total,
    meta,
    recaudado,
    aportes: f.aportes,
    fechaLimite: f.fecha_limite,
    diasRestantes: f.dias_restantes,
    pct: Math.min(100, Math.floor((recaudado / meta) * 100)),
    falta: Math.max(0, meta - recaudado),
    completa,
    vencida,
    abierta: f.estado === "publicado" && f.etapa_estado === "en_curso" && !completa && !vencida,
  };
}

export async function proyectosPublicados() {
  const filas = await sql<F>(
    `${SELECT_PROYECTO} where p.estado in ('publicado', 'finalizado') order by p.publicado_el desc`,
  );
  return filas.map(aProyecto);
}

export async function proyectoPorSlug(slug: string) {
  const f = await sqlUno<F>(`${SELECT_PROYECTO} where p.slug = $1`, [slug]);
  return f ? aProyecto(f) : null;
}

export async function proyectosDeClub(clubId: number) {
  const filas = await sql<F>(`${SELECT_PROYECTO} where p.club_id = $1 order by p.creado_el desc`, [clubId]);
  return filas.map(aProyecto);
}

/** El destacado del inicio: el proyecto abierto al que menos le falta para completar su etapa. */
export function elegirDestacado(proyectos: Proyecto[]) {
  const abiertos = proyectos.filter((p) => p.abierta);
  const lista = abiertos.length ? abiertos : proyectos;
  return [...lista].sort((a, b) => a.falta - b.falta)[0] ?? null;
}

export async function etapasDeProyecto(proyectoId: number): Promise<Etapa[]> {
  const filas = await sql<F>(
    `select e.id, e.numero, e.titulo, e.presupuesto, e.meta, e.arrastre, e.estado,
       e.fecha_limite::text as fecha_limite, r.estado as rendicion,
       (e.arrastre + coalesce((select sum(a.monto) from aportes a
          where a.etapa_id = e.id and a.estado = 'confirmado'), 0))::int as recaudado
     from etapas e left join rendiciones r on r.etapa_id = e.id
     where e.proyecto_id = $1 order by e.numero`,
    [proyectoId],
  );
  return filas.map((f) => ({
    id: f.id,
    numero: f.numero,
    titulo: f.titulo,
    presupuesto: f.presupuesto,
    meta: f.meta,
    arrastre: f.arrastre,
    estado: f.estado,
    fechaLimite: f.fecha_limite,
    recaudado: f.recaudado,
    rendicion: f.rendicion,
  }));
}

/** Quiénes aportaron: solo nombres, nunca montos, DNI ni correos. */
export async function muro(proyectoId: number, limite = 12) {
  const filas = await sql<F>(
    `select a.nombre, a.apellido, a.anonimo, a.aportante, a.confirmado_el
     from aportes a join etapas e on e.id = a.etapa_id
     where e.proyecto_id = $1 and a.estado = 'confirmado'
     order by a.confirmado_el desc limit $2`,
    [proyectoId, limite],
  );
  return filas.map((f) => ({
    nombre: f.anonimo ? "Anónimo" : `${f.nombre} ${f.apellido}`.trim(),
    empresa: f.aportante === "empresa",
    cuando: f.confirmado_el as Date,
  }));
}

// ───────────────────────── Ligas y clubes ─────────────────────────

export async function ligas() {
  return sql<{ id: number; slug: string; nombre: string; descripcion: string; clubes: number }>(
    `select l.id, l.slug, l.nombre, l.descripcion,
       (select count(distinct c.id) from clubes c join proyectos p on p.club_id = c.id
          where c.liga_id = l.id and p.estado = 'publicado')::int as clubes
     from ligas l order by l.nombre`,
  );
}

export async function ligaPorSlug(slug: string) {
  return sqlUno<{ id: number; slug: string; nombre: string; descripcion: string }>(
    "select id, slug, nombre, descripcion from ligas where slug = $1",
    [slug],
  );
}

const SELECT_CLUB = `
  select c.id, c.slug, c.nombre, c.barrio, c.ciudad, c.historia, c.conduccion, c.actividades, c.escudo_id,
    c.alias, c.titular, c.cuit, l.nombre as liga_nombre, l.slug as liga_slug
  from clubes c left join ligas l on l.id = c.liga_id`;

function aClub(f: F): Club {
  return {
    id: f.id,
    slug: f.slug,
    nombre: f.nombre,
    barrio: f.barrio,
    ciudad: f.ciudad,
    historia: f.historia,
    conduccion: f.conduccion,
    actividades: f.actividades,
    escudoId: f.escudo_id,
    alias: f.alias,
    titular: f.titular,
    cuit: f.cuit,
    ligaNombre: f.liga_nombre,
    ligaSlug: f.liga_slug,
  };
}

export async function clubPorSlug(slug: string) {
  const f = await sqlUno<F>(`${SELECT_CLUB} where c.slug = $1`, [slug]);
  return f ? aClub(f) : null;
}

export async function clubPorId(id: number) {
  const f = await sqlUno<F>(`${SELECT_CLUB} where c.id = $1`, [id]);
  return f ? aClub(f) : null;
}

export async function clubesDeLiga(ligaId: number) {
  const filas = await sql<F>(`${SELECT_CLUB} where c.liga_id = $1 order by c.nombre`, [ligaId]);
  return filas.map(aClub);
}

export async function notasDeClub(clubId: number) {
  return sql<{ fecha: string; texto: string }>(
    "select fecha::text as fecha, texto from notas_club where club_id = $1 order by fecha desc limit 5",
    [clubId],
  );
}

export async function fotosDeClub(clubId: number) {
  return sql<{ id: number; archivoId: string; pie: string }>(
    'select id, archivo_id as "archivoId", pie from fotos_club where club_id = $1 order by id',
    [clubId],
  );
}

export const MAXIMO_FOTOS_CLUB = 8;

/** El club edita su identidad: textos y, si subió uno nuevo, el escudo. */
export async function actualizarClub(
  clubId: number,
  d: { barrio: string; ciudad: string; historia: string; conduccion: string; actividades: string; escudoId: string | null },
) {
  await sql(
    `update clubes set barrio = $2, ciudad = $3, historia = $4, conduccion = $5, actividades = $6,
       escudo_id = coalesce($7, escudo_id) where id = $1`,
    [clubId, d.barrio, d.ciudad, d.historia, d.conduccion, d.actividades, d.escudoId],
  );
}

export async function agregarFotoClub(clubId: number, archivoId: string, pie: string) {
  await sql("insert into fotos_club (club_id, archivo_id, pie) values ($1, $2, $3)", [clubId, archivoId, pie]);
}

export async function quitarFotoClub(clubId: number, fotoId: number) {
  await sql("delete from fotos_club where id = $2 and club_id = $1", [clubId, fotoId]);
}

export async function agregarNota(clubId: number, texto: string) {
  await sql("insert into notas_club (club_id, texto) values ($1, $2)", [clubId, texto]);
}

// ───────────────────────── Archivos ─────────────────────────

const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const PESO_MAXIMO = 4 * 1024 * 1024;

/** Guarda un archivo subido. Devuelve su id, o null si no vino archivo. */
export async function guardarArchivo(archivo: FormDataEntryValue | null, publico: boolean, soloImagen = false) {
  if (!archivo || typeof archivo === "string" || archivo.size === 0) return null;
  if (soloImagen && archivo.type === "application/pdf") throw new Error("Tiene que ser una imagen (JPG, PNG o WebP).");
  if (!TIPOS_PERMITIDOS.includes(archivo.type)) throw new Error("El archivo tiene que ser una foto (JPG, PNG) o un PDF.");
  if (archivo.size > PESO_MAXIMO) throw new Error("El archivo pesa más de 4 MB.");
  const contenido = Buffer.from(await archivo.arrayBuffer());
  const f = await sqlUno<{ id: string }>(
    "insert into archivos (nombre, tipo, publico, contenido) values ($1, $2, $3, $4) returning id",
    [archivo.name.slice(0, 120), archivo.type, publico, contenido],
  );
  return f!.id;
}

export async function archivoPorId(id: string) {
  return sqlUno<{ id: string; nombre: string; tipo: string; publico: boolean; contenido: Uint8Array }>(
    "select id, nombre, tipo, publico, contenido from archivos where id = $1",
    [id],
  );
}

/** Club dueño de un archivo privado (por el aporte o la rendición que lo usa). */
export async function clubDeArchivo(id: string) {
  const f = await sqlUno<{ club_id: number }>(
    `select p.club_id from etapas e join proyectos p on p.id = e.proyecto_id
     where e.id in (
       select etapa_id from aportes where comprobante_id = $1
       union select etapa_id from rendiciones where factura_id = $1)
     limit 1`,
    [id],
  );
  return f?.club_id ?? null;
}

// ───────────────────────── Aportes ─────────────────────────

const SELECT_APORTE = `
  select a.id, a.etapa_id, a.monto, a.nombre, a.apellido, a.dni, a.email, a.anonimo, a.aportante,
    a.medio, a.estado, a.comprobante_id, a.creado_el,
    mc.nombre as cargado_por, mr.nombre as resuelto_por,
    p.slug as proyecto_slug, p.titulo as proyecto_titulo, c.id as club_id, c.nombre as club_nombre
  from aportes a
  join etapas e on e.id = a.etapa_id
  join proyectos p on p.id = e.proyecto_id
  join clubes c on c.id = p.club_id
  left join miembros mc on mc.id = a.cargado_por
  left join miembros mr on mr.id = a.resuelto_por`;

function aAporte(f: F): Aporte {
  return {
    id: f.id,
    etapaId: f.etapa_id,
    monto: f.monto,
    nombre: f.nombre,
    apellido: f.apellido,
    dni: f.dni,
    email: f.email,
    anonimo: f.anonimo,
    aportante: f.aportante,
    medio: f.medio,
    estado: f.estado,
    comprobanteId: f.comprobante_id,
    creadoEl: f.creado_el,
    cargadoPor: f.cargado_por,
    resueltoPor: f.resuelto_por,
    proyectoSlug: f.proyecto_slug,
    proyectoTitulo: f.proyecto_titulo,
    clubId: f.club_id,
    clubNombre: f.club_nombre,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function esUuid(valor: string) {
  return UUID.test(valor);
}

export async function aportePorId(id: string) {
  if (!esUuid(id)) return null;
  const f = await sqlUno<F>(`${SELECT_APORTE} where a.id = $1`, [id]);
  return f ? aAporte(f) : null;
}

export async function aportesDeEtapa(etapaId: number, estado: Aporte["estado"]) {
  const filas = await sql<F>(
    `${SELECT_APORTE} where a.etapa_id = $1 and a.estado = $2 order by coalesce(a.confirmado_el, a.creado_el) desc`,
    [etapaId, estado],
  );
  return filas.map(aAporte);
}

export interface DatosAporte {
  etapaId: number;
  monto: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  anonimo: boolean;
  medio: Aporte["medio"];
  aportante?: Aporte["aportante"];
}

/** Crea el aporte antes de pagar. Queda "iniciado" hasta que se paga o se sube el comprobante. */
export async function crearAporte(d: DatosAporte) {
  const f = await sqlUno<{ id: string }>(
    `insert into aportes (etapa_id, monto, nombre, apellido, dni, email, anonimo, medio, aportante)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
    [d.etapaId, d.monto, d.nombre, d.apellido, d.dni, d.email.toLowerCase(), d.anonimo, d.medio, d.aportante ?? "persona"],
  );
  return f!.id;
}

/** La persona subió el comprobante: el aporte espera al club. */
export async function marcarPendiente(id: string, comprobanteId: string | null) {
  await sql(
    "update aportes set estado = 'pendiente', comprobante_id = $2 where id = $1 and estado = 'iniciado'",
    [id, comprobanteId],
  );
}

/**
 * Confirma un aporte. Es idempotente: si ya estaba confirmado no hace nada,
 * así el aviso de Mercado Pago puede llegar más de una vez sin duplicar.
 */
export async function confirmarAporte(id: string, opciones: { miembroId?: number; mpPagoId?: string } = {}) {
  const f = await sqlUno<F>(
    `update aportes set estado = 'confirmado', confirmado_el = now(),
       resuelto_por = coalesce($2, resuelto_por), mp_pago_id = coalesce($3, mp_pago_id)
     where id = $1 and estado in ('iniciado', 'pendiente') returning etapa_id`,
    [id, opciones.miembroId ?? null, opciones.mpPagoId ?? null],
  );
  if (!f) return false;

  const aporte = (await aportePorId(id))!;
  await enviarCorreo(
    aporte.email,
    `Constancia de tu aporte a ${aporte.clubNombre}`,
    `Hola ${aporte.nombre}:\n\nRecibimos tu aporte de ${pesos(aporte.monto)} para "${aporte.proyectoTitulo}" de ${aporte.clubNombre}.\n\n` +
      `Aportante: ${aporte.nombre} ${aporte.apellido}${aporte.dni ? ` · DNI ${aporte.dni}` : ""}\nMedio: ${nombreMedio(aporte.medio)}\nCódigo: ${aporte.id.slice(0, 8)}\n\n` +
      `Podés seguir el avance en ${urlBase()}/proyectos/${aporte.proyectoSlug}\n\nGracias por bancar a tu club.`,
  );
  await revisarEtapaCompleta(aporte.etapaId);
  return true;
}

export async function rechazarAporte(id: string, miembroId: number) {
  await sql(
    "update aportes set estado = 'rechazado', resuelto_por = $2 where id = $1 and estado = 'pendiente'",
    [id, miembroId],
  );
}

export function nombreMedio(medio: Aporte["medio"]) {
  return { mercadopago: "Mercado Pago", transferencia: "Transferencia", efectivo: "Efectivo" }[medio];
}

/** Si la etapa llegó a la meta, la marca completa y avisa una sola vez a quienes aportaron. */
async function revisarEtapaCompleta(etapaId: number) {
  const f = await sqlUno<F>(
    `update etapas e set estado = 'completa'
     where e.id = $1 and e.estado = 'en_curso'
       and e.arrastre + coalesce((select sum(monto) from aportes where etapa_id = e.id and estado = 'confirmado'), 0) >= e.meta
     returning e.proyecto_id, e.numero`,
    [etapaId],
  );
  if (!f) return;
  const p = await sqlUno<F>(
    "select p.slug, p.titulo, c.nombre as club from proyectos p join clubes c on c.id = p.club_id where p.id = $1",
    [f.proyecto_id],
  );
  await avisarAportantes(
    etapaId,
    `Llegamos: la etapa ${f.numero} de "${p!.titulo}" está completa`,
    `Gracias a vos y a otras personas, ${p!.club} juntó lo que hacía falta para la etapa ${f.numero}. ` +
      `Ahora el club compra y en unos días te mostramos las fotos y la rendición.\n\nVer el proyecto: ${urlBase()}/proyectos/${p!.slug}`,
  );
}

async function avisarAportantes(etapaId: number, asunto: string, cuerpo: string) {
  const filas = await sql<{ email: string }>(
    "select distinct email from aportes where etapa_id = $1 and estado = 'confirmado' and email <> ''",
    [etapaId],
  );
  for (const { email } of filas) await enviarCorreo(email, asunto, cuerpo);
}

// ───────────────────────── Panel del club ─────────────────────────

export interface DatosProyecto {
  titulo: string;
  necesidad: string;
  descripcion: string;
  etapas: { titulo: string; presupuesto: number }[];
}

/** El club carga un proyecto y lo manda a revisión de Club +. */
export async function crearProyecto(clubId: number, miembroId: number, d: DatosProyecto) {
  const club = await clubPorId(clubId);
  let slug = slugificar(`${d.titulo} ${club!.slug}`);
  if (await sqlUno("select 1 from proyectos where slug = $1", [slug])) slug += "-" + Date.now().toString(36).slice(-4);
  const p = await sqlUno<{ id: number }>(
    `insert into proyectos (slug, club_id, titulo, necesidad, descripcion, estado, creado_por)
     values ($1, $2, $3, $4, $5, 'en_revision', $6) returning id`,
    [slug, clubId, d.titulo, d.necesidad, d.descripcion, miembroId],
  );
  let n = 1;
  for (const e of d.etapas) {
    await sql(
      "insert into etapas (proyecto_id, numero, titulo, presupuesto, meta) values ($1, $2, $3, $4, $5)",
      [p!.id, n++, e.titulo, e.presupuesto, metaDesdePresupuesto(e.presupuesto)],
    );
  }
  return slug;
}

export async function rendicionDeEtapa(etapaId: number): Promise<Rendicion | null> {
  const f = await sqlUno<F>(
    `select id, etapa_id, proveedor, monto_gastado, fecha_compra::text as fecha_compra, texto,
       factura_id, foto_antes_id, foto_despues_id, recaudado, sobrante, estado, revisada_el
     from rendiciones where etapa_id = $1`,
    [etapaId],
  );
  if (!f) return null;
  return {
    id: f.id,
    etapaId: f.etapa_id,
    proveedor: f.proveedor,
    montoGastado: f.monto_gastado,
    fechaCompra: f.fecha_compra,
    texto: f.texto,
    facturaId: f.factura_id,
    fotoAntesId: f.foto_antes_id,
    fotoDespuesId: f.foto_despues_id,
    recaudado: f.recaudado,
    sobrante: f.sobrante,
    estado: f.estado,
    revisadaEl: f.revisada_el,
  };
}

/** Lo que queda para la etapa siguiente: recaudado menos comisión de Club + menos lo gastado. */
export function calcularSobrante(recaudado: number, gastado: number) {
  return Math.max(0, Math.round(recaudado * (1 - COMISION)) - gastado);
}

export async function enviarRendicion(
  etapaId: number,
  miembroId: number,
  d: { proveedor: string; montoGastado: number; fechaCompra: string; texto: string; facturaId: string | null; fotoAntesId: string | null; fotoDespuesId: string | null },
) {
  const e = await sqlUno<{ recaudado: number }>(
    `select (e.arrastre + coalesce((select sum(monto) from aportes where etapa_id = e.id and estado = 'confirmado'), 0))::int as recaudado
     from etapas e where e.id = $1`,
    [etapaId],
  );
  await sql(
    `insert into rendiciones (etapa_id, proveedor, monto_gastado, fecha_compra, texto, factura_id, foto_antes_id, foto_despues_id, recaudado, sobrante, enviada_por)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     on conflict (etapa_id) do update set proveedor = excluded.proveedor, monto_gastado = excluded.monto_gastado,
       fecha_compra = excluded.fecha_compra, texto = excluded.texto,
       factura_id = coalesce(excluded.factura_id, rendiciones.factura_id),
       foto_antes_id = coalesce(excluded.foto_antes_id, rendiciones.foto_antes_id),
       foto_despues_id = coalesce(excluded.foto_despues_id, rendiciones.foto_despues_id),
       recaudado = excluded.recaudado, sobrante = excluded.sobrante, enviada_el = now()
     where rendiciones.estado = 'en_revision'`,
    [etapaId, d.proveedor, d.montoGastado, d.fechaCompra, d.texto, d.facturaId, d.fotoAntesId, d.fotoDespuesId,
      e!.recaudado, calcularSobrante(e!.recaudado, d.montoGastado), miembroId],
  );
}

// ───────────────────────── Panel de Club + ─────────────────────────

export async function proyectosEnRevision() {
  const filas = await sql<F>(`${SELECT_PROYECTO} where p.estado = 'en_revision' order by p.creado_el`);
  return filas.map(aProyecto);
}

/** Club + aprueba el proyecto: se publica y se abre la etapa 1 con su plazo. */
export async function publicarProyecto(proyectoId: number, escena: string) {
  const p = await sqlUno<{ id: number }>(
    "update proyectos set estado = 'publicado', escena = $2, publicado_el = now() where id = $1 and estado = 'en_revision' returning id",
    [proyectoId, escena],
  );
  if (!p) return;
  await abrirEtapa(proyectoId, 1, 0);
}

export async function devolverProyecto(proyectoId: number) {
  await sql("update proyectos set estado = 'borrador' where id = $1 and estado = 'en_revision'", [proyectoId]);
}

async function abrirEtapa(proyectoId: number, numero: number, arrastre: number) {
  const f = await sqlUno<{ id: number }>(
    `update etapas set estado = 'en_curso', abierta_el = now(), arrastre = $3,
       fecha_limite = current_date + ${DIAS_POR_ETAPA}
     where proyecto_id = $1 and numero = $2 and estado = 'pendiente' returning id`,
    [proyectoId, numero, arrastre],
  );
  return f?.id ?? null;
}

export async function rendicionesEnRevision() {
  return sql<F>(
    `select r.id, r.etapa_id, r.proveedor, r.monto_gastado, r.fecha_compra::text as fecha_compra, r.texto,
       r.factura_id, r.foto_antes_id, r.foto_despues_id, r.recaudado, r.sobrante,
       e.numero, e.titulo as etapa_titulo, e.meta, p.titulo as proyecto_titulo, p.slug, c.nombre as club
     from rendiciones r join etapas e on e.id = r.etapa_id
     join proyectos p on p.id = e.proyecto_id join clubes c on c.id = p.club_id
     where r.estado = 'en_revision' order by r.enviada_el`,
  );
}

/**
 * Club + aprueba la rendición: la etapa queda rendida, el sobrante pasa a la
 * siguiente y esa etapa se abre. Si no hay más etapas, el proyecto termina.
 */
export async function aprobarRendicion(rendicionId: number) {
  const r = await sqlUno<F>(
    "update rendiciones set estado = 'aprobada', revisada_el = now() where id = $1 and estado = 'en_revision' returning etapa_id, sobrante",
    [rendicionId],
  );
  if (!r) return;
  const e = await sqlUno<F>(
    "update etapas set estado = 'rendida' where id = $1 returning proyecto_id, numero",
    [r.etapa_id],
  );
  const siguiente = await abrirEtapa(e!.proyecto_id, e!.numero + 1, r.sobrante);
  if (!siguiente) await sql("update proyectos set estado = 'finalizado' where id = $1", [e!.proyecto_id]);
  const p = await sqlUno<F>(
    "select p.slug, p.titulo, c.nombre as club from proyectos p join clubes c on c.id = p.club_id where p.id = $1",
    [e!.proyecto_id],
  );
  await avisarAportantes(
    r.etapa_id,
    `Ya se compró: mirá en qué se usó tu aporte`,
    `${p!.club} ya compró lo de la etapa ${e!.numero} de "${p!.titulo}". Te mostramos cuánto se juntó, cuánto se gastó y las fotos de cómo quedó.\n\n` +
      `Ver la rendición y las fotos: ${urlBase()}/proyectos/${p!.slug}/rendicion/${e!.numero}`,
  );
}

export async function resumenPorClub() {
  return sql<{ club: string; slug: string; proyectos: number; recaudado: number; aportes: number; pendientes: number }>(
    `select c.nombre as club, c.slug,
       (select count(*) from proyectos p where p.club_id = c.id and p.estado in ('publicado', 'finalizado'))::int as proyectos,
       coalesce(sum(a.monto) filter (where a.estado = 'confirmado'), 0)::int as recaudado,
       (count(a.id) filter (where a.estado = 'confirmado'))::int as aportes,
       (count(a.id) filter (where a.estado = 'pendiente'))::int as pendientes
     from clubes c
     left join proyectos p on p.club_id = c.id
     left join etapas e on e.proyecto_id = p.id
     left join aportes a on a.etapa_id = e.id
     group by c.id, c.nombre, c.slug order by c.nombre`,
  );
}

export async function ultimosCorreos(limite = 30) {
  return sql<{ id: number; para: string; asunto: string; cuerpo: string; enviado: boolean; creado_el: Date }>(
    "select id, para, asunto, cuerpo, enviado, creado_el from correos order by id desc limit $1",
    [limite],
  );
}

export async function darDeBaja(email: string) {
  await sql("insert into bajas_correo (email) values ($1) on conflict do nothing", [email.toLowerCase()]);
}
