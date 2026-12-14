import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sqlUno } from "./db";
import { claveCorrecta, firmar, firmaValida } from "./claves";

/**
 * Sesión del panel. En la demo es una cookie firmada con el id del miembro.
 * Al pasar a producción este archivo es el que se reemplaza por Supabase Auth:
 * el resto del sitio solo usa miembroActual(), exigirClub() y exigirAdmin().
 */

const COOKIE = "cm_sesion";
const DURACION = 60 * 60 * 24 * 14; // 14 días

export interface Miembro {
  id: number;
  email: string;
  nombre: string;
  rol: "club" | "admin";
  clubId: number | null;
  clubNombre: string | null;
}

const SELECT = `
  select m.id, m.email, m.nombre, m.rol, m.club_id as "clubId", c.nombre as "clubNombre", m.clave_hash,
    (m.activo and not coalesce(c.suspendido, false)) as habilitado
  from miembros m left join clubes c on c.id = m.club_id`;

export async function ingresar(email: string, clave: string) {
  const m = await sqlUno<Miembro & { clave_hash: string | null; habilitado: boolean }>(`${SELECT} where m.email = $1`, [
    email.trim().toLowerCase(),
  ]);
  if (!m || !m.habilitado || !claveCorrecta(clave, m.clave_hash)) return null;
  await abrirSesion(m.id);
  return m;
}

export async function abrirSesion(miembroId: number) {
  const vence = Math.floor(Date.now() / 1000) + DURACION;
  const cuerpo = `${miembroId}.${vence}`;
  (await cookies()).set(COOKIE, `${cuerpo}.${firmar("sesion:" + cuerpo)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DURACION,
    path: "/",
  });
}

export async function salir() {
  (await cookies()).delete(COOKIE);
}

export async function miembroActual(): Promise<Miembro | null> {
  const valor = (await cookies()).get(COOKIE)?.value;
  if (!valor) return null;
  const [id, vence, firma] = valor.split(".");
  if (!id || !vence || !firma) return null;
  if (!firmaValida(`sesion:${id}.${vence}`, firma)) return null;
  if (Number(vence) < Date.now() / 1000) return null;
  const m = await sqlUno<Miembro & { clave_hash?: string | null; habilitado?: boolean }>(`${SELECT} where m.id = $1`, [Number(id)]);
  // Un usuario quitado o de un club suspendido pierde la sesión en el acto.
  if (!m || !m.habilitado) return null;
  delete m.clave_hash;
  delete m.habilitado;
  return m;
}

/** Para páginas y acciones del panel del club. */
export async function exigirClub() {
  const m = await miembroActual();
  if (!m) redirect("/ingresar");
  if (m.rol !== "club" || !m.clubId) redirect("/admin");
  return m as Miembro & { clubId: number; clubNombre: string };
}

/** Para páginas y acciones del equipo de Club +. */
export async function exigirAdmin() {
  const m = await miembroActual();
  if (!m) redirect("/ingresar");
  if (m.rol !== "admin") redirect("/panel");
  return m;
}
