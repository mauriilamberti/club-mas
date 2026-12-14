import "server-only";
import { cookies } from "next/headers";
import { sql, sqlUno } from "./db";
import { firmar, firmaValida } from "./claves";
import { NIVELES_SOCIO, nivelSocio, urlBase } from "./config";

/**
 * Club + Socios. Es socia toda persona con al menos un aporte confirmado.
 * No tiene clave: entra con un enlace que le llega al correo con el que aportó.
 */

const COOKIE = "cm_socio";
const DURACION = 60 * 60 * 24 * 30; // 30 días
const MINUTOS_ENLACE = 60;

const PERSONA_CONFIRMADA = "a.estado = 'confirmado' and a.aportante = 'persona' and a.email <> ''";

export interface Socio {
  id: number;
  email: string;
  nombre: string;
  desde: Date;
  nivel: (typeof NIVELES_SOCIO)[number];
  proyectos: { titulo: string; slug: string; club: string }[];
}

/** Devuelve el número de socio de ese correo, o null si todavía no tiene aportes confirmados. */
export async function socioPorEmail(email: string) {
  const e = email.trim().toLowerCase();
  const tiene = await sqlUno(`select 1 as si from aportes a where lower(a.email) = $1 and ${PERSONA_CONFIRMADA} limit 1`, [e]);
  if (!tiene) return null;
  const fila = await sqlUno<{ id: number }>(
    "insert into socios (email) values ($1) on conflict (email) do update set email = excluded.email returning id",
    [e],
  );
  return fila?.id ?? null;
}

export function enlaceSocio(socioId: number) {
  const vence = Math.floor(Date.now() / 1000) + MINUTOS_ENLACE * 60;
  return `${urlBase()}/socios/entrar?s=${socioId}&v=${vence}&f=${firmar(`socio:${socioId}.${vence}`)}`;
}

export function enlaceSocioValido(s: string, v: string, f: string) {
  if (!/^\d+$/.test(s) || !/^\d+$/.test(v) || !f) return false;
  return firmaValida(`socio:${s}.${v}`, f) && Number(v) > Date.now() / 1000;
}

export async function abrirSesionSocio(socioId: number) {
  const vence = Math.floor(Date.now() / 1000) + DURACION;
  const cuerpo = `${socioId}.${vence}`;
  (await cookies()).set(COOKIE, `${cuerpo}.${firmar("sesion-socio:" + cuerpo)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DURACION,
    path: "/",
  });
}

export async function cerrarSesionSocio() {
  (await cookies()).delete(COOKIE);
}

export async function socioActual(): Promise<Socio | null> {
  const valor = (await cookies()).get(COOKIE)?.value;
  if (!valor) return null;
  const [id, vence, firma] = valor.split(".");
  if (!id || !vence || !firma) return null;
  if (!firmaValida(`sesion-socio:${id}.${vence}`, firma)) return null;
  if (Number(vence) < Date.now() / 1000) return null;
  return socioPorId(Number(id));
}

/** Código corto que cambia todos los días: el comercio lo usa para comprobar que la credencial es real. */
export function codigoCredencial(socioId: number) {
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Jujuy" });
  return firmar(`credencial:${socioId}:${hoy}`).slice(0, 6).toUpperCase();
}

/** Lo que ve el comercio al verificar: nombre de pila con inicial y nivel. Null si el código no es el de hoy. */
export async function verificarCredencial(numero: string, codigo: string) {
  const id = Number(numero.replace(/\D/g, ""));
  if (!id || codigo.trim().toUpperCase() !== codigoCredencial(id)) return null;
  const socio = await socioPorId(id);
  if (!socio) return null;
  const [nombre, ...resto] = socio.nombre.split(" ");
  const apellido = resto.at(-1);
  return { id: socio.id, nombre: `${nombre}${apellido ? ` ${apellido[0]}.` : ""}`, nivel: socio.nivel };
}

async function socioPorId(id: number): Promise<Socio | null> {
  const base = await sqlUno<{ id: number; email: string; creado_el: Date }>(
    "select id, email, creado_el from socios where id = $1",
    [id],
  );
  if (!base) return null;
  const proyectos = await sql<{ titulo: string; slug: string; club: string }>(
    `select p.titulo, p.slug, c.nombre as club
     from aportes a join etapas e on e.id = a.etapa_id join proyectos p on p.id = e.proyecto_id
       join clubes c on c.id = p.club_id
     where lower(a.email) = $1 and ${PERSONA_CONFIRMADA}
     group by p.id, p.titulo, p.slug, c.nombre order by min(a.confirmado_el)`,
    [base.email],
  );
  const nivel = nivelSocio(proyectos.length);
  if (!nivel) return null;
  const datos = await sqlUno<{ nombre: string; apellido: string; primero: Date }>(
    `select a.nombre, a.apellido,
       (select min(a2.confirmado_el) from aportes a2 where lower(a2.email) = $1 and a2.estado = 'confirmado') as primero
     from aportes a where lower(a.email) = $1 and ${PERSONA_CONFIRMADA}
     order by a.confirmado_el desc limit 1`,
    [base.email],
  );
  return {
    id: base.id,
    email: base.email,
    nombre: `${datos?.nombre ?? ""} ${datos?.apellido ?? ""}`.trim(),
    desde: datos?.primero ?? base.creado_el,
    nivel,
    proyectos,
  };
}

// ───────────────────────── Beneficios ─────────────────────────

export interface Beneficio {
  id: number;
  clubId: number | null;
  ofrece: string;
  titulo: string;
  detalle: string;
  nivelMinimo: number;
  vence: Date | null;
  activo: boolean;
  vencido: boolean;
  estado: "pendiente" | "aprobado" | "rechazado";
}

const SELECT_BENEFICIO = `
  select b.id, b.club_id as "clubId", b.ofrece, b.titulo, b.detalle, b.nivel_minimo as "nivelMinimo",
    b.vence, b.activo, b.estado, (b.vence is not null and b.vence < current_date) as vencido
  from beneficios b`;

/** Los que ve la gente: aprobados por Club +, activos y sin vencer. */
export async function beneficiosVigentes() {
  return sql<Beneficio>(
    `${SELECT_BENEFICIO} where b.activo and b.estado = 'aprobado' and (b.vence is null or b.vence >= current_date) order by b.nivel_minimo, b.id desc`,
  );
}

/** Todos, para el equipo de Club +; con clubId, solo los de ese club. */
export async function beneficiosCargados(clubId?: number) {
  return clubId
    ? sql<Beneficio>(`${SELECT_BENEFICIO} where b.club_id = $1 order by b.id desc`, [clubId])
    : sql<Beneficio>(`${SELECT_BENEFICIO} order by b.id desc`);
}

export async function crearBeneficio(d: {
  clubId: number | null;
  ofrece: string;
  titulo: string;
  detalle: string;
  nivelMinimo: number;
  vence: string | null;
  miembroId: number;
  /** Los que carga un club esperan la aprobación de Club +. */
  pendiente?: boolean;
}) {
  await sql(
    `insert into beneficios (club_id, ofrece, titulo, detalle, nivel_minimo, vence, creado_por, estado)
     values ($1, $2, $3, $4, $5, $6::date, $7, $8)`,
    [d.clubId, d.ofrece, d.titulo, d.detalle, d.nivelMinimo, d.vence, d.miembroId, d.pendiente ? "pendiente" : "aprobado"],
  );
}

/** Club + aprueba o rechaza un beneficio que cargó un club. Devuelve el beneficio para avisar. */
export async function resolverBeneficio(id: number, aprobar: boolean) {
  const f = await sql<{ clubId: number | null; titulo: string }>(
    `update beneficios set estado = $2 where id = $1 and estado = 'pendiente' returning club_id as "clubId", titulo`,
    [id, aprobar ? "aprobado" : "rechazado"],
  );
  return f[0] ?? null;
}

/** Pausa o reactiva. Con clubId solo toca beneficios de ese club. */
export async function activarBeneficio(id: number, activo: boolean, clubId?: number) {
  if (clubId) await sql("update beneficios set activo = $2 where id = $1 and club_id = $3", [id, activo, clubId]);
  else await sql("update beneficios set activo = $2 where id = $1", [id, activo]);
}

/** Cuántas personas hay en cada nivel, contando por correo. */
export async function sociosPorNivel() {
  const filas = await sql<{ proyectos: number }>(
    `select count(distinct e.proyecto_id) as proyectos
     from aportes a join etapas e on e.id = a.etapa_id
     where ${PERSONA_CONFIRMADA} group by lower(a.email)`,
  );
  const cuenta = NIVELES_SOCIO.map((n) => ({ ...n, personas: 0 }));
  for (const f of filas) {
    const n = nivelSocio(Number(f.proyectos));
    if (n) cuenta[n.nivel - 1].personas++;
  }
  const registrados = await sqlUno<{ n: number }>("select count(*) as n from socios");
  return { niveles: cuenta, total: filas.length, conCredencial: Number(registrados?.n ?? 0) };
}
