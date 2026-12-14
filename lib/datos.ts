import "server-only";
import { sql, sqlUno } from "./db";
import { enviarCorreo } from "./correo";
import { limpiarArchivo, PESO_MAXIMO } from "./archivos";
import { avisarClub, avisarEquipo, tareasProgramadas } from "./avisos";
import type { TipoEntidad } from "./config";
import { comisionDe, DIAS_ANTES_DE_COMPETIR, DIAS_PARA_RENDIR, DIAS_POR_ETAPA, metaDesdePresupuesto, nivelSocio, urlBase } from "./config";
import { pesos, slugificar } from "./formato";

// ───────────────────────── Tipos ─────────────────────────

export interface Proyecto {
  id: number;
  slug: string;
  titulo: string;
  necesidad: string;
  descripcion: string;
  /** La idea completa, contada en detalle. */
  detalle: string;
  /** A quiénes beneficia. */
  beneficia: string;
  escena: string;
  estado: "borrador" | "en_revision" | "publicado" | "pausado" | "cancelado" | "finalizado";
  /** Lo que Club + le dijo al club al devolver, pausar o cancelar. */
  observaciones: string;
  clubSuspendido: boolean;
  etapaExtendida: boolean;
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
  /** Etapa a la que se suman los aportes nuevos: la actual, o la siguiente si la actual ya llegó a la meta. */
  clubTipo: TipoEntidad;
  clubDisciplina: string;
  clubAval: string;
  competencia: string;
  competenciaFecha: string | null;
  competenciaLugar: string;
  competenciaNota: string;
  /** Sobrante que vino de la etapa anterior (ya pagó comisión). */
  arrastre: number;
  etapaAportesId: number;
  /** La etapa actual está completa y lo que entra ahora ya suma a la siguiente. */
  adelanta: boolean;
  /** Lo que ya se juntó para la etapa siguiente. */
  adelantado: number;
  /** Fecha límite para rendir la etapa cerrada, y si ya pasó sin rendición aprobada. */
  rendirHasta: string | null;
  rendicionAtrasada: boolean;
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
  rendicion: "en_revision" | "devuelta" | "aprobada" | null;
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
  estado: "iniciado" | "pendiente" | "confirmado" | "rechazado" | "anulado";
  motivo: string;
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
  /** Frase corta que se lee bajo el nombre. */
  lema: string;
  /** Color propio (#rrggbb) o vacío. */
  color: string;
  portadaId: string | null;
  objetivos: string;
  ofrece: string;
  fundacion: string;
  instagram: string;
  facebook: string;
  alias: string;
  titular: string;
  cuit: string;
  ligaNombre: string | null;
  ligaSlug: string | null;
  ligaId: number | null;
  suspendido: boolean;
  tipo: TipoEntidad;
  disciplina: string;
  avalEntidad: string;
  avalContacto: string;
  identidadVerificada: boolean;
  menor: boolean;
  tutor: string;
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
  estado: "en_revision" | "devuelta" | "aprobada";
  /** En qué va a usar el club lo que sobró, cuando no hay etapa siguiente. */
  destinoSobrante: string;
  observaciones: string;
  revisadaEl: Date | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type F = Record<string, any>;

// ───────────────────────── Proyectos ─────────────────────────

const SELECT_PROYECTO = `
  select p.id, p.slug, p.titulo, p.necesidad, p.descripcion, p.detalle, p.beneficia, p.escena, p.estado, p.observaciones,
    c.suspendido as club_suspendido, c.tipo as club_tipo, c.disciplina as club_disciplina, c.aval_entidad as club_aval,
    p.competencia, p.competencia_fecha::text as competencia_fecha, p.competencia_lugar, p.competencia_nota, e.extendida as etapa_extendida,
    c.id as club_id, c.slug as club_slug, c.nombre as club_nombre, c.escudo_id as club_escudo_id,
    e.id as etapa_id, e.numero as etapa_numero, e.titulo as etapa_titulo, e.estado as etapa_estado,
    e.meta, e.arrastre, e.fecha_limite::text as fecha_limite,
    (e.fecha_limite < current_date) as vencida,
    (e.fecha_limite - current_date)::int as dias_restantes,
    (select count(*) from etapas x where x.proyecto_id = p.id)::int as etapas_total,
    (e.arrastre + coalesce((select sum(a.monto) from aportes a
       where a.etapa_id = e.id and a.estado = 'confirmado'), 0))::int as recaudado,
    (select count(*) from aportes a where a.etapa_id = e.id and a.estado = 'confirmado')::int as aportes,
    sig.id as siguiente_id,
    coalesce((select sum(a.monto) from aportes a where a.etapa_id = sig.id and a.estado = 'confirmado'), 0)::int as adelantado,
    (coalesce(e.cerrada_el::date, e.fecha_limite) + ${DIAS_PARA_RENDIR})::text as rendir_hasta,
    (coalesce(e.cerrada_el::date, e.fecha_limite) + ${DIAS_PARA_RENDIR} < current_date) as rendir_vencido
  from proyectos p
  join clubes c on c.id = p.club_id
  join lateral (
    select * from etapas e where e.proyecto_id = p.id
    order by (e.estado = 'rendida'), case when e.estado = 'rendida' then -e.numero else e.numero end
    limit 1
  ) e on true
  left join etapas sig on sig.proyecto_id = p.id and sig.numero = e.numero + 1 and sig.estado = 'pendiente'`;

function aProyecto(f: F): Proyecto {
  const meta = Number(f.meta);
  const recaudado = Number(f.recaudado);
  const completa = f.etapa_estado === "completa" || f.etapa_estado === "rendida" || recaudado >= meta;
  const vencida = Boolean(f.vencida);
  const enCurso = f.etapa_estado === "en_curso" && !completa && !vencida;
  // Con la etapa completa y otra por delante, el proyecto sigue recibiendo: suma a la etapa siguiente.
  const adelanta = f.etapa_estado === "completa" && f.siguiente_id !== null;
  // Etapa cerrada (completa o vencida) que todavía no tiene la rendición aprobada.
  const porRendir = f.etapa_estado === "completa" || (f.etapa_estado === "en_curso" && vencida);
  return {
    id: f.id,
    slug: f.slug,
    titulo: f.titulo,
    necesidad: f.necesidad,
    descripcion: f.descripcion,
    detalle: f.detalle,
    beneficia: f.beneficia,
    escena: f.escena,
    estado: f.estado,
    observaciones: f.observaciones,
    clubSuspendido: Boolean(f.club_suspendido),
    etapaExtendida: Boolean(f.etapa_extendida),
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
    abierta: f.estado === "publicado" && !f.club_suspendido && (enCurso || adelanta),
    arrastre: Number(f.arrastre),
    clubTipo: f.club_tipo,
    clubDisciplina: f.club_disciplina,
    clubAval: f.club_aval,
    competencia: f.competencia,
    competenciaFecha: f.competencia_fecha,
    competenciaLugar: f.competencia_lugar,
    competenciaNota: f.competencia_nota,
    etapaAportesId: adelanta ? f.siguiente_id : f.etapa_id,
    adelanta,
    adelantado: adelanta ? Number(f.adelantado) : 0,
    rendirHasta: porRendir ? f.rendir_hasta : null,
    rendicionAtrasada: porRendir && Boolean(f.rendir_vencido),
  };
}

/** Estados en los que la página del proyecto se puede ver desde afuera. */
export function esVisible(estado: Proyecto["estado"]) {
  return estado === "publicado" || estado === "pausado" || estado === "cancelado" || estado === "finalizado";
}

export async function proyectosPublicados() {
  const filas = await sql<F>(
    `${SELECT_PROYECTO} where p.estado in ('publicado', 'finalizado') and not c.suspendido order by p.publicado_el desc`,
  );
  return filas.map(aProyecto);
}

export async function proyectoPorSlug(slug: string) {
  const f = await sqlUno<F>(`${SELECT_PROYECTO} where p.slug = $1`, [slug]);
  return f ? aProyecto(f) : null;
}

export async function proyectoPorId(id: number) {
  const f = await sqlUno<F>(`${SELECT_PROYECTO} where p.id = $1`, [id]);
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
    `select a.nombre, a.apellido, a.anonimo, a.aportante, a.confirmado_el,
       (select count(distinct e2.proyecto_id) from aportes a2 join etapas e2 on e2.id = a2.etapa_id
        where a2.estado = 'confirmado' and a2.email <> '' and lower(a2.email) = lower(a.email)) as proyectos
     from aportes a join etapas e on e.id = a.etapa_id
     where e.proyecto_id = $1 and a.estado = 'confirmado'
     order by a.confirmado_el desc limit $2`,
    [proyectoId, limite],
  );
  return filas.map((f) => ({
    nombre: f.anonimo ? "Anónimo" : `${f.nombre} ${f.apellido}`.trim(),
    empresa: f.aportante === "empresa",
    // Marca de Club + Socios: solo desde el segundo nivel y nunca para anónimos o empresas.
    nivelSocio: f.anonimo || f.aportante === "empresa" ? 0 : (nivelSocio(Number(f.proyectos))?.nivel ?? 0),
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
    c.alias, c.titular, c.cuit, c.suspendido, c.tipo, c.disciplina, c.aval_entidad, c.aval_contacto,
    c.identidad_verificada, c.menor, c.tutor, c.lema, c.color, c.portada_id, c.objetivos, c.ofrece, c.fundacion, c.instagram, c.facebook, c.liga_id, l.nombre as liga_nombre, l.slug as liga_slug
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
    lema: f.lema,
    color: f.color,
    portadaId: f.portada_id,
    objetivos: f.objetivos,
    ofrece: f.ofrece,
    fundacion: f.fundacion,
    instagram: f.instagram,
    facebook: f.facebook,
    alias: f.alias,
    titular: f.titular,
    cuit: f.cuit,
    ligaNombre: f.liga_nombre,
    ligaSlug: f.liga_slug,
    ligaId: f.liga_id,
    suspendido: Boolean(f.suspendido),
    tipo: f.tipo,
    disciplina: f.disciplina,
    avalEntidad: f.aval_entidad,
    avalContacto: f.aval_contacto,
    identidadVerificada: Boolean(f.identidad_verificada),
    menor: Boolean(f.menor),
    tutor: f.tutor,
  };
}

/** Deportistas independientes que se listan en el inicio: solo los que ya tienen la identidad verificada. */
export async function deportistas() {
  const filas = await sql<F>(`${SELECT_CLUB} where c.tipo <> 'club' and c.identidad_verificada and not c.suspendido order by c.nombre`);
  return filas.map(aClub);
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
  const filas = await sql<F>(`${SELECT_CLUB} where c.liga_id = $1 and not c.suspendido order by c.nombre`, [ligaId]);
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

export interface DatosPerfil {
  barrio: string;
  ciudad: string;
  historia: string;
  conduccion: string;
  actividades: string;
  lema: string;
  color: string;
  objetivos: string;
  ofrece: string;
  fundacion: string;
  instagram: string;
  facebook: string;
  escudoId: string | null;
  portadaId: string | null;
  quitarPortada: boolean;
}

/** Perfil público de la entidad: textos, color y, si se subieron, escudo y portada. Lo edita el club o Club +. */
export async function actualizarClub(clubId: number, d: DatosPerfil) {
  await sql(
    `update clubes set barrio = $2, ciudad = $3, historia = $4, conduccion = $5, actividades = $6,
       escudo_id = coalesce($7, escudo_id), lema = $8, color = $9, objetivos = $10, ofrece = $11, fundacion = $12,
       instagram = $13, facebook = $14, portada_id = case when $16 then null else coalesce($15, portada_id) end
     where id = $1`,
    [clubId, d.barrio, d.ciudad, d.historia, d.conduccion, d.actividades, d.escudoId, d.lema, d.color, d.objetivos, d.ofrece,
      d.fundacion, d.instagram, d.facebook, d.portadaId, d.quitarPortada],
  );
}

export async function cambiarEscudo(clubId: number, escudoId: string) {
  await sql("update clubes set escudo_id = $2 where id = $1", [clubId, escudoId]);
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

/** Tope de subidas por hora en todo el sitio: si se supera, alguien está abusando y se frena. */
const SUBIDAS_POR_HORA = 300;

/**
 * Guarda un archivo subido, ya revisado y limpio (ver lib/archivos.ts).
 * Devuelve su id, o null si no vino archivo.
 */
export async function guardarArchivo(archivo: FormDataEntryValue | null, publico: boolean, soloImagen = false) {
  if (!archivo || typeof archivo === "string" || archivo.size === 0) return null;
  if (archivo.size > PESO_MAXIMO) throw new Error("El archivo pesa más de 4 MB.");
  const recientes = await sqlUno<{ n: number }>("select count(*)::int as n from archivos where creado_el > now() - interval '1 hour'");
  if ((recientes?.n ?? 0) >= SUBIDAS_POR_HORA) throw new Error("Estamos recibiendo demasiados archivos. Probá de nuevo en un rato.");
  const limpio = await limpiarArchivo(Buffer.from(await archivo.arrayBuffer()), { soloImagen });
  const f = await sqlUno<{ id: string }>(
    "insert into archivos (nombre, tipo, publico, contenido) values ($1, $2, $3, $4) returning id",
    [limpio.nombre, limpio.tipo, publico, limpio.contenido],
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
    a.medio, a.estado, a.motivo, a.comprobante_id, a.creado_el,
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
    motivo: f.motivo,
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

/** Aportes de la etapa actual y, si ya se junta por adelantado, también los de la siguiente. */
export async function aportesDeProyectoActivo(p: Proyecto, estado: Aporte["estado"]) {
  const actuales = await aportesDeEtapa(p.etapaId, estado);
  if (p.etapaAportesId === p.etapaId) return actuales;
  return [...(await aportesDeEtapa(p.etapaAportesId, estado)), ...actuales];
}

/** Freno contra abuso: demasiados intentos de aporte con el mismo correo o DNI en una hora. */
export async function demasiadosIntentos(email: string, dni: string) {
  const f = await sqlUno<{ n: number }>(
    `select count(*)::int as n from aportes
     where creado_el > now() - interval '1 hour' and estado in ('iniciado', 'pendiente')
       and (lower(email) = $1 or (dni <> '' and dni = $2))`,
    [email.toLowerCase(), dni],
  );
  return (f?.n ?? 0) >= 6;
}

/** Freno contra abuso en el formulario de empresas: por correo y por proyecto, en un día. */
export async function demasiadasPropuestas(proyectoId: number, email: string) {
  const f = await sqlUno<{ suyas: number; todas: number }>(
    `select (count(*) filter (where lower(email) = $2))::int as suyas, (count(*) filter (where proyecto_id = $1))::int as todas
     from propuestas_empresa where creado_el > now() - interval '1 day'`,
    [proyectoId, email.toLowerCase()],
  );
  return (f?.suyas ?? 0) >= 3 || (f?.todas ?? 0) >= 20;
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
  const filas = await sql(
    "update aportes set estado = 'pendiente', comprobante_id = $2 where id = $1 and estado = 'iniciado' returning id",
    [id, comprobanteId],
  );
  if (!filas.length) return;
  const a = (await aportePorId(id))!;
  await avisarClub(
    a.clubId,
    `Transferencia nueva por confirmar: ${pesos(a.monto)}`,
    `${a.nombre} ${a.apellido} avisó que transfirió ${pesos(a.monto)} para "${a.proyectoTitulo}" y subió el comprobante. ` +
      `Fijate si entró a la cuenta del club y confirmala o rechazala en Aportes. Hasta entonces no suma a la barra.`,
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
      `Podés seguir el avance en ${urlBase()}/proyectos/${aporte.proyectoSlug}\n\n` +
      (aporte.aportante === "persona"
        ? `Con este aporte ya sos parte de Club + Socios. Tu credencial y los beneficios están en ${urlBase()}/socios\n\n`
        : "") +
      `Gracias por bancar a tu club.`,
    { siempre: true },
  );
  await revisarEtapaCompleta(aporte.etapaId);
  return true;
}

export async function rechazarAporte(id: string, miembroId: number, motivo = "") {
  const razon = motivo || "El club no encontró la transferencia en su cuenta.";
  const filas = await sql(
    "update aportes set estado = 'rechazado', resuelto_por = $2, motivo = $3 where id = $1 and estado = 'pendiente' returning id",
    [id, miembroId, razon],
  );
  if (!filas.length) return;
  const aporte = (await aportePorId(id))!;
  await enviarCorreo(
    aporte.email,
    `No pudimos confirmar tu transferencia a ${aporte.clubNombre}`,
    `Hola ${aporte.nombre}:\n\n${aporte.clubNombre} revisó tu transferencia de ${pesos(aporte.monto)} para "${aporte.proyectoTitulo}" y no la pudo confirmar.\n\n` +
      `Motivo: ${razon}\n\nSi la plata salió de tu cuenta, respondé este correo con el comprobante y lo revisamos. ` +
      `Si querés volver a intentarlo: ${urlBase()}/proyectos/${aporte.proyectoSlug}`,
    { siempre: true },
  );
}

export function nombreMedio(medio: Aporte["medio"]) {
  return { mercadopago: "Mercado Pago", transferencia: "Transferencia", efectivo: "Efectivo" }[medio];
}

/** Si la etapa llegó a la meta, la marca completa y avisa una sola vez a quienes aportaron. */
async function revisarEtapaCompleta(etapaId: number) {
  const f = await sqlUno<F>(
    `update etapas e set estado = 'completa', cerrada_el = now()
     where e.id = $1 and e.estado = 'en_curso'
       and e.arrastre + coalesce((select sum(monto) from aportes where etapa_id = e.id and estado = 'confirmado'), 0) >= e.meta
     returning e.proyecto_id, e.numero`,
    [etapaId],
  );
  if (!f) return;
  const p = await sqlUno<F>(
    "select p.slug, p.titulo, p.club_id, c.nombre as club from proyectos p join clubes c on c.id = p.club_id where p.id = $1",
    [f.proyecto_id],
  );
  await avisarClub(
    p!.club_id,
    `Etapa completa: "${p!.titulo}" llegó a la meta`,
    `La etapa ${f.numero} de "${p!.titulo}" llegó a la meta. Ahora toca comprar y rendir desde Rendir, con el resumen de la compra, la factura y las fotos. Tienen ${DIAS_PARA_RENDIR} días. Sin rendición aprobada no se abre la etapa siguiente.`,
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
  detalle?: string;
  beneficia?: string;
  competencia?: string;
  competenciaFecha?: string | null;
  competenciaLugar?: string;
}

/** El club carga un proyecto y lo manda a revisión de Club +. */
export async function crearProyecto(clubId: number, miembroId: number, d: DatosProyecto) {
  const club = await clubPorId(clubId);
  let slug = slugificar(`${d.titulo} ${club!.slug}`);
  if (await sqlUno("select 1 from proyectos where slug = $1", [slug])) slug += "-" + Date.now().toString(36).slice(-4);
  const p = await sqlUno<{ id: number }>(
    `insert into proyectos (slug, club_id, titulo, necesidad, descripcion, estado, creado_por, competencia, competencia_fecha, competencia_lugar, detalle, beneficia)
     values ($1, $2, $3, $4, $5, 'en_revision', $6, $7, $8::date, $9, $10, $11) returning id`,
    [slug, clubId, d.titulo, d.necesidad, d.descripcion, miembroId, d.competencia ?? "", d.competenciaFecha ?? null, d.competenciaLugar ?? "", d.detalle ?? "", d.beneficia ?? ""],
  );
  let n = 1;
  for (const e of d.etapas) {
    await sql(
      "insert into etapas (proyecto_id, numero, titulo, presupuesto, meta) values ($1, $2, $3, $4, $5)",
      [p!.id, n++, e.titulo, e.presupuesto, metaDesdePresupuesto(e.presupuesto)],
    );
  }
  await avisarEquipo(
    `Proyecto nuevo para revisar: ${d.titulo}`,
    `${club!.nombre} cargó el proyecto "${d.titulo}" con ${d.etapas.length} etapa${d.etapas.length === 1 ? "" : "s"}. Está esperando tu revisión en el Tablero.`,
  );
  return slug;
}

// ───────────────────────── Detalle e imágenes del proyecto ─────────────────────────

export const MAXIMO_IMAGENES_PROYECTO = 10;

export interface ImagenProyecto {
  id: number;
  archivoId: string;
  tipo: "foto" | "plano";
  pie: string;
}

export async function imagenesDeProyecto(proyectoId: number) {
  return sql<ImagenProyecto>(
    'select id, archivo_id as "archivoId", tipo, pie from imagenes_proyecto where proyecto_id = $1 order by (tipo = \'plano\') desc, id',
    [proyectoId],
  );
}

export async function guardarDetalleProyecto(proyectoId: number, detalle: string, beneficia: string) {
  await sql("update proyectos set detalle = $2, beneficia = $3 where id = $1", [proyectoId, detalle, beneficia]);
}

export async function agregarImagenProyecto(proyectoId: number, archivoId: string, tipo: "foto" | "plano", pie: string) {
  await sql("insert into imagenes_proyecto (proyecto_id, archivo_id, tipo, pie) values ($1, $2, $3, $4)", [proyectoId, archivoId, tipo, pie]);
}

export async function quitarImagenProyecto(proyectoId: number, imagenId: number) {
  await sql("delete from imagenes_proyecto where id = $2 and proyecto_id = $1", [proyectoId, imagenId]);
}

export async function rendicionDeEtapa(etapaId: number): Promise<Rendicion | null> {
  const f = await sqlUno<F>(
    `select id, etapa_id, proveedor, monto_gastado, fecha_compra::text as fecha_compra, texto,
       factura_id, foto_antes_id, foto_despues_id, recaudado, sobrante, estado, observaciones, revisada_el, destino_sobrante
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
    destinoSobrante: f.destino_sobrante,
    observaciones: f.observaciones,
    revisadaEl: f.revisada_el,
  };
}

/** Lo que queda después de la compra: recaudado menos comisión de Club + (solo sobre lo nuevo) menos lo gastado. */
export function calcularSobrante(recaudado: number, gastado: number, arrastre = 0) {
  return Math.max(0, recaudado - comisionDe(recaudado, arrastre) - gastado);
}

export async function enviarRendicion(
  etapaId: number,
  miembroId: number,
  d: { proveedor: string; montoGastado: number; fechaCompra: string; texto: string; facturaId: string | null; fotoAntesId: string | null; fotoDespuesId: string | null; destinoSobrante?: string },
) {
  const e = await sqlUno<{ recaudado: number; arrastre: number }>(
    `select e.arrastre, (e.arrastre + coalesce((select sum(monto) from aportes where etapa_id = e.id and estado = 'confirmado'), 0))::int as recaudado
     from etapas e where e.id = $1`,
    [etapaId],
  );
  await sql(
    `insert into rendiciones (etapa_id, proveedor, monto_gastado, fecha_compra, texto, factura_id, foto_antes_id, foto_despues_id, recaudado, sobrante, enviada_por, destino_sobrante)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     on conflict (etapa_id) do update set proveedor = excluded.proveedor, monto_gastado = excluded.monto_gastado,
       fecha_compra = excluded.fecha_compra, texto = excluded.texto,
       factura_id = coalesce(excluded.factura_id, rendiciones.factura_id),
       foto_antes_id = coalesce(excluded.foto_antes_id, rendiciones.foto_antes_id),
       foto_despues_id = coalesce(excluded.foto_despues_id, rendiciones.foto_despues_id),
       recaudado = excluded.recaudado, sobrante = excluded.sobrante, destino_sobrante = excluded.destino_sobrante, enviada_el = now(),
       estado = 'en_revision', observaciones = ''
     where rendiciones.estado in ('en_revision', 'devuelta')`,
    [etapaId, d.proveedor, d.montoGastado, d.fechaCompra, d.texto, d.facturaId, d.fotoAntesId, d.fotoDespuesId,
      e!.recaudado, calcularSobrante(e!.recaudado, d.montoGastado, e!.arrastre), miembroId, d.destinoSobrante ?? ""],
  );
  await avisarEquipo(
    `Rendición para revisar: ${d.proveedor}, ${pesos(d.montoGastado)}`,
    `Un club envió la rendición de una etapa: gastó ${pesos(d.montoGastado)} en ${d.proveedor}. Está esperando tu revisión en el Tablero.`,
  );
}

// ───────────────────────── Panel de Club + ─────────────────────────

export async function proyectosEnRevision() {
  const filas = await sql<F>(`${SELECT_PROYECTO} where p.estado = 'en_revision' order by p.creado_el`);
  return filas.map(aProyecto);
}

/** Club + aprueba el proyecto: se publica y se abre la etapa 1 con su plazo. */
/** Qué le falta a la entidad para que su proyecto se pueda publicar. Vacío si está todo. */
export async function faltaParaPublicar(proyectoId: number) {
  const c = await sqlUno<F>(
    `select c.tipo, c.identidad_verificada, c.aval_entidad, c.menor, c.tutor, c.alias
     from proyectos p join clubes c on c.id = p.club_id where p.id = $1`,
    [proyectoId],
  );
  if (!c) return "No encontramos el proyecto.";
  if (c.tipo === "club") return "";
  if (!c.identidad_verificada) return "Falta verificar la identidad del deportista.";
  if (!c.aval_entidad) return "Falta el aval de una federación, asociación o club.";
  if (c.menor && !c.tutor) return "Es menor de edad y falta el tutor a cargo.";
  return "";
}

export async function publicarProyecto(proyectoId: number, escena: string) {
  const p = await sqlUno<{ id: number }>(
    "update proyectos set estado = 'publicado', escena = $2, publicado_el = now() where id = $1 and estado = 'en_revision' returning id",
    [proyectoId, escena],
  );
  if (!p) return;
  await abrirEtapa(proyectoId, 1, 0);
  const datos = await sqlUno<F>("select club_id, titulo, slug from proyectos where id = $1", [proyectoId]);
  await avisarClub(
    datos!.club_id,
    `Tu proyecto "${datos!.titulo}" ya está publicado`,
    `Club + aprobó "${datos!.titulo}" y ya recibe aportes. La etapa 1 tiene ${DIAS_POR_ETAPA} días. Compartilo desde Compartir en el panel.\n\nPágina del proyecto: ${urlBase()}/proyectos/${datos!.slug}`,
  );
}

export async function devolverProyecto(proyectoId: number, observaciones = "") {
  await sql("update proyectos set estado = 'borrador', observaciones = $2 where id = $1 and estado = 'en_revision'", [proyectoId, observaciones]);
}

async function abrirEtapa(proyectoId: number, numero: number, arrastre: number) {
  const f = await sqlUno<{ id: number }>(
    `update etapas set estado = 'en_curso', abierta_el = now(), arrastre = $3,
       fecha_limite = coalesce(
         (select greatest(current_date + 1, least(current_date + ${DIAS_POR_ETAPA}, p.competencia_fecha - ${DIAS_ANTES_DE_COMPETIR}))
          from proyectos p where p.id = $1 and p.competencia_fecha is not null),
         current_date + ${DIAS_POR_ETAPA})
     where proyecto_id = $1 and numero = $2 and estado = 'pendiente' returning id`,
    [proyectoId, numero, arrastre],
  );
  // Puede abrir ya completa, si se juntó por adelantado mientras se rendía la anterior.
  if (f) await revisarEtapaCompleta(f.id);
  return f?.id ?? null;
}

export async function rendicionesEnRevision() {
  return sql<F>(
    `select r.id, r.etapa_id, r.proveedor, r.monto_gastado, r.fecha_compra::text as fecha_compra, r.texto,
       r.factura_id, r.foto_antes_id, r.foto_despues_id, r.recaudado, r.sobrante,
       e.numero, e.titulo as etapa_titulo, e.meta, e.arrastre, p.titulo as proyecto_titulo, p.slug, c.nombre as club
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
  const cancelado = await sqlUno("select 1 as si from proyectos where id = $1 and estado = 'cancelado'", [e!.proyecto_id]);
  if (!cancelado) {
    const siguiente = await abrirEtapa(e!.proyecto_id, e!.numero + 1, r.sobrante);
    if (!siguiente) await sql("update proyectos set estado = 'finalizado' where id = $1", [e!.proyecto_id]);
  }
  const p = await sqlUno<F>(
    "select p.slug, p.titulo, p.club_id, c.nombre as club from proyectos p join clubes c on c.id = p.club_id where p.id = $1",
    [e!.proyecto_id],
  );
  await avisarClub(
    p!.club_id,
    `Rendición aprobada: etapa ${e!.numero} de "${p!.titulo}"`,
    `Club + aprobó la rendición de la etapa ${e!.numero}. Ya está publicada y les avisamos a quienes aportaron.`,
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

// ───────────────────────── Panel de Club +: tablero ─────────────────────────

export interface Tablero {
  recaudado: number;
  aportes: number;
  proyectosActivos: number;
  clubes: number;
  proyectosPorRevisar: number;
  rendicionesPorRevisar: number;
  transferenciasPorConfirmar: number;
  propuestasNuevas: number;
}

export async function tablero() {
  // Recordatorios y limpieza: además del programador diario, corren cada vez que se abre el tablero.
  await tareasProgramadas();
  return (await sqlUno<Tablero>(
    `select
       (select coalesce(sum(monto), 0) from aportes where estado = 'confirmado')::int as recaudado,
       (select count(*) from aportes where estado = 'confirmado')::int as aportes,
       (select count(*) from proyectos where estado = 'publicado')::int as "proyectosActivos",
       (select count(*) from clubes)::int as clubes,
       (select count(*) from proyectos where estado = 'en_revision')::int as "proyectosPorRevisar",
       (select count(*) from rendiciones where estado = 'en_revision')::int as "rendicionesPorRevisar",
       (select count(*) from aportes where estado = 'pendiente')::int as "transferenciasPorConfirmar",
       (select count(*) from propuestas_empresa where estado = 'nueva')::int as "propuestasNuevas"`,
  ))!;
}

/** Etapas cerradas cuya rendición pasó los 30 días sin enviarse. */
export async function rendicionesAtrasadas() {
  return sql<{ id: number; slug: string; proyecto: string; club: string; numero: number; dias: number }>(
    `select p.id, p.slug, p.titulo as proyecto, c.nombre as club, e.numero,
       (current_date - (coalesce(e.cerrada_el::date, e.fecha_limite) + ${DIAS_PARA_RENDIR}))::int as dias
     from etapas e join proyectos p on p.id = e.proyecto_id join clubes c on c.id = p.club_id
     where p.estado in ('publicado', 'pausado')
       and (e.estado = 'completa' or (e.estado = 'en_curso' and e.fecha_limite < current_date))
       and coalesce(e.cerrada_el::date, e.fecha_limite) + ${DIAS_PARA_RENDIR} < current_date
       and not exists (select 1 from rendiciones r where r.etapa_id = e.id and r.estado in ('en_revision', 'aprobada'))
     order by dias desc`,
  );
}

/** Etapas en curso que vencen en los próximos días (o ya vencieron). */
export async function etapasPorVencer(dias = 7) {
  return sql<{ slug: string; proyecto: string; club: string; numero: number; meta: number; recaudado: number; dias: number }>(
    `select p.slug, p.titulo as proyecto, c.nombre as club, e.numero, e.meta,
       (e.arrastre + coalesce((select sum(a.monto) from aportes a where a.etapa_id = e.id and a.estado = 'confirmado'), 0))::int as recaudado,
       (e.fecha_limite - current_date)::int as dias
     from etapas e join proyectos p on p.id = e.proyecto_id join clubes c on c.id = p.club_id
     where e.estado = 'en_curso' and p.estado = 'publicado' and e.fecha_limite <= current_date + $1::int
     order by e.fecha_limite`,
    [dias],
  );
}

// ───────────────────────── Panel de Club +: clubes y ligas ─────────────────────────

export interface ClubAdmin {
  id: number;
  slug: string;
  nombre: string;
  liga: string | null;
  ciudad: string;
  alias: string;
  mpUsuarioId: string | null;
  escudoId: string | null;
  proyectos: number;
  suspendido: boolean;
}

export async function clubesAdmin() {
  return sql<ClubAdmin>(
    `select c.id, c.slug, c.nombre, l.nombre as liga, c.ciudad, c.alias, c.mp_usuario_id as "mpUsuarioId", c.escudo_id as "escudoId", c.suspendido,
       (select count(*) from proyectos p where p.club_id = c.id)::int as proyectos
     from clubes c left join ligas l on l.id = c.liga_id order by c.nombre`,
  );
}

export interface UsuarioClub {
  id: number;
  clubId: number;
  nombre: string;
  email: string;
  /** Ya eligió su clave. */
  activo: boolean;
  /** Club + le quitó el acceso. */
  quitado: boolean;
}

export async function usuariosDeClubes() {
  return sql<UsuarioClub>(
    `select id, club_id as "clubId", nombre, email, (clave_hash is not null) as activo, (not activo) as quitado
     from miembros where rol = 'club' and club_id is not null order by id`,
  );
}

async function slugLibre(tabla: "ligas" | "clubes", nombre: string) {
  let slug = slugificar(nombre) || tabla;
  if (await sqlUno(`select 1 from ${tabla} where slug = $1`, [slug])) slug += "-" + Date.now().toString(36).slice(-4);
  return slug;
}

export async function crearLiga(nombre: string, descripcion: string) {
  await sql("insert into ligas (slug, nombre, descripcion) values ($1, $2, $3)", [
    await slugLibre("ligas", nombre),
    nombre,
    descripcion,
  ]);
}

export async function crearClub(d: { nombre: string; ligaId: number | null; barrio: string; ciudad: string; tipo?: TipoEntidad; disciplina?: string }) {
  const fila = await sqlUno<{ id: number }>(
    "insert into clubes (slug, liga_id, nombre, barrio, ciudad, tipo, disciplina) values ($1, $2, $3, $4, $5, $6, $7) returning id",
    [await slugLibre("clubes", d.nombre), d.ligaId, d.nombre, d.barrio, d.ciudad, d.tipo ?? "club", d.disciplina ?? ""],
  );
  return fila!.id;
}

/** Suma un usuario a un club, sin clave: la define él con el enlace de activación. */
export async function crearUsuarioClub(clubId: number, nombre: string, email: string) {
  if (await sqlUno("select 1 from miembros where email = $1", [email])) return null;
  const fila = await sqlUno<{ id: number }>(
    "insert into miembros (email, nombre, rol, club_id) values ($1, $2, 'club', $3) returning id",
    [email, nombre, clubId],
  );
  return fila!.id;
}

/** Guarda la clave de un usuario que todavía no tenía. Devuelve false si ya estaba activo. */
export async function definirClave(miembroId: number, claveHash: string) {
  const filas = await sql(
    "update miembros set clave_hash = $2 where id = $1 and clave_hash is null returning id",
    [miembroId, claveHash],
  );
  return filas.length > 0;
}

// ───────────────────────── Panel de Club +: aportes ─────────────────────────

export interface AporteAdmin {
  id: string;
  creado_el: Date;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  monto: number;
  medio: Aporte["medio"];
  estado: Aporte["estado"];
  aportante: string;
  club: string;
  proyecto: string;
  etapa: number;
}

export const ESTADOS_APORTE: Record<string, string> = {
  confirmado: "Confirmado",
  pendiente: "Por confirmar",
  iniciado: "Sin terminar",
  rechazado: "Rechazado",
  anulado: "Anulado",
};

export async function buscarAportes(f: { q?: string; estado?: string; clubId?: number; medio?: string }, limite = 100) {
  const donde: string[] = [];
  const valores: unknown[] = [];
  const q = (f.q ?? "").trim();
  if (q) {
    valores.push(`%${q.replace(/[%_\\]/g, "\\$&")}%`);
    const n = valores.length;
    donde.push(`((a.nombre || ' ' || a.apellido) ilike $${n} or a.dni ilike $${n} or a.email ilike $${n})`);
  }
  if (f.estado && f.estado in ESTADOS_APORTE) {
    valores.push(f.estado);
    donde.push(`a.estado = $${valores.length}`);
  }
  if (f.medio && ["mercadopago", "transferencia", "efectivo"].includes(f.medio)) {
    valores.push(f.medio);
    donde.push(`a.medio = $${valores.length}`);
  }
  if (f.clubId) {
    valores.push(f.clubId);
    donde.push(`c.id = $${valores.length}`);
  }
  valores.push(limite);
  return sql<AporteAdmin>(
    `select a.id, a.creado_el, a.nombre, a.apellido, a.dni, a.email, a.monto, a.medio, a.estado, a.aportante,
       c.nombre as club, p.titulo as proyecto, e.numero as etapa
     from aportes a join etapas e on e.id = a.etapa_id join proyectos p on p.id = e.proyecto_id
       join clubes c on c.id = p.club_id
     ${donde.length ? "where " + donde.join(" and ") : ""}
     order by a.creado_el desc limit $${valores.length}`,
    valores,
  );
}

// ───────────────────────── Empresas ─────────────────────────

export const TIPOS_PROPUESTA: Record<string, string> = {
  aporte: "Aporte con agradecimiento",
  patrocinio: "Patrocinio del proyecto",
  igualacion: "Igualar los aportes",
};

export const ESTADOS_PROPUESTA: Record<string, string> = {
  nueva: "Nueva",
  contactada: "Contactada",
  acordada: "Acordada",
  pagada: "Pagada",
  descartada: "Descartada",
};

export interface Propuesta {
  id: number;
  tipo: string;
  monto: number;
  nombre_visible: string;
  razon_social: string;
  cuit: string;
  contacto: string;
  email: string;
  telefono: string;
  estado: string;
  creado_el: Date;
  proyecto: string;
  slug: string;
  club: string;
  proyecto_id: number;
  pagado: number | null;
  pagada_el: Date | null;
  /** En una igualación acordada: lo que lleva igualado hasta ahora. */
  igualado: number;
}

export async function crearPropuesta(
  proyectoId: number,
  d: Pick<Propuesta, "tipo" | "monto" | "nombre_visible" | "razon_social" | "cuit" | "contacto" | "email" | "telefono">,
) {
  await sql(
    `insert into propuestas_empresa (proyecto_id, tipo, monto, nombre_visible, razon_social, cuit, contacto, email, telefono)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [proyectoId, d.tipo, d.monto, d.nombre_visible, d.razon_social, d.cuit, d.contacto, d.email, d.telefono],
  );
  await avisarEquipo(
    `Propuesta nueva de una empresa: ${d.nombre_visible}`,
    `${d.nombre_visible} mandó una propuesta (${TIPOS_PROPUESTA[d.tipo]}, ${pesos(d.monto)}). Contacto: ${d.contacto}, ${d.email}. Está en Empresas.`,
  );
}

export async function propuestas() {
  return sql<Propuesta>(
    `select pe.*, p.titulo as proyecto, p.slug, c.nombre as club,
       least(pe.monto, coalesce((
         select sum(a.monto) from aportes a join etapas e on e.id = a.etapa_id
         where e.proyecto_id = pe.proyecto_id and a.estado = 'confirmado' and a.aportante = 'persona'
           and a.confirmado_el >= pe.acordada_el), 0))::int as igualado
     from propuestas_empresa pe join proyectos p on p.id = pe.proyecto_id join clubes c on c.id = p.club_id
     order by (pe.estado = 'nueva') desc, pe.creado_el desc`,
  );
}

/**
 * La empresa transfirió: entra como aporte confirmado en la etapa que está juntando y la propuesta
 * queda pagada. En una igualación, eso la cierra. Devuelve un texto de error o null.
 */
export async function registrarPagoEmpresa(id: number, monto: number, miembroId: number) {
  const pe = await sqlUno<F>("select * from propuestas_empresa where id = $1 and estado = 'acordada'", [id]);
  if (!pe) return "La propuesta tiene que estar acordada para registrar el pago.";
  const p = await proyectoPorId(pe.proyecto_id);
  if (!p || !(p.abierta || p.etapaEstado === "en_curso")) return "El proyecto no tiene una etapa juntando plata: no hay dónde sumar el pago.";
  const aporteId = await crearAporte({
    etapaId: p.etapaAportesId,
    monto,
    nombre: pe.nombre_visible,
    apellido: "",
    dni: "",
    email: pe.email,
    anonimo: false,
    medio: "transferencia",
    aportante: "empresa",
  });
  await sql("update aportes set cargado_por = $2 where id = $1", [aporteId, miembroId]);
  await sql("update propuestas_empresa set estado = 'pagada', pagado = $2, pagada_el = now(), aporte_id = $3 where id = $1", [id, monto, aporteId]);
  await confirmarAporte(aporteId, { miembroId });
  return null;
}

export async function cambiarEstadoPropuesta(id: number, estado: string) {
  if (!(estado in ESTADOS_PROPUESTA) || estado === "pagada") return;
  await sql(
    `update propuestas_empresa set estado = $2,
       acordada_el = case when $2 = 'acordada' then coalesce(acordada_el, now()) else acordada_el end
     where id = $1`,
    [id, estado],
  );
}

export interface EmpresasDeProyecto {
  patrocinador: string | null;
  /** Igualación acordada: la empresa pone lo mismo que la gente, hasta el tope. */
  igualacion: { nombre: string; tope: number; igualado: number; cerrada: boolean } | null;
}

/**
 * Lo que se muestra de las empresas en la página del proyecto: solo propuestas acordadas.
 * Lo igualado es una promesa: sube la barra recién cuando la empresa transfiere y el club lo confirma.
 */
export async function empresasDeProyecto(proyectoId: number): Promise<EmpresasDeProyecto> {
  const filas = await sql<{ tipo: string; nombre: string; tope: number; igualado: number; pagada: boolean }>(
    `select pe.tipo, pe.nombre_visible as nombre, pe.monto as tope, (pe.estado = 'pagada') as pagada,
       case when pe.estado = 'pagada' then pe.pagado else least(pe.monto, coalesce((
         select sum(a.monto) from aportes a join etapas e on e.id = a.etapa_id
         where e.proyecto_id = pe.proyecto_id and a.estado = 'confirmado' and a.aportante = 'persona'
           and a.confirmado_el >= pe.acordada_el), 0)) end::int as igualado
     from propuestas_empresa pe
     where pe.proyecto_id = $1 and pe.estado in ('acordada', 'pagada') and pe.tipo in ('patrocinio', 'igualacion')
     order by pe.acordada_el`,
    [proyectoId],
  );
  const ig = filas.find((f) => f.tipo === "igualacion");
  return {
    patrocinador: filas.find((f) => f.tipo === "patrocinio")?.nombre ?? null,
    igualacion: ig ? { nombre: ig.nombre, tope: ig.tope, igualado: ig.igualado, cerrada: Boolean(ig.pagada) } : null,
  };
}
