import "server-only";
import { headers } from "next/headers";
import { sql, sqlUno } from "./db";
import { firmar } from "./claves";

/**
 * Frenos contra abuso. Cada cosa que se quiere limitar (un ingreso fallido, un formulario enviado)
 * deja una fila en "intentos"; antes de aceptar otra se cuenta cuántas hubo en los últimos minutos.
 */

/** Huella de quien visita, sacada de su dirección. Vacía si no se puede saber (por ejemplo, en la compu de desarrollo). */
export async function visitante() {
  const h = await headers();
  const ip = (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "").trim();
  return ip ? firmar("visitante:" + ip) : "";
}

export async function anotarIntento(tipo: string, clave: string) {
  if (clave) await sql("insert into intentos (tipo, clave) values ($1, $2)", [tipo, clave.slice(0, 160)]);
}

/** ¿Ya hubo "maximo" intentos de ese tipo y esa clave en los últimos "minutos"? */
export async function frenado(tipo: string, clave: string, maximo: number, minutos: number) {
  if (!clave) return false;
  const f = await sqlUno<{ n: number }>(
    "select count(*)::int as n from intentos where tipo = $1 and clave = $2 and creado_el > now() - make_interval(mins => $3::int)",
    [tipo, clave.slice(0, 160), minutos],
  );
  return (f?.n ?? 0) >= maximo;
}

export async function olvidarIntentos(tipo: string, clave: string) {
  if (clave) await sql("delete from intentos where tipo = $1 and clave = $2", [tipo, clave.slice(0, 160)]);
}

/**
 * Para formularios públicos: si este visitante ya mandó demasiados, devuelve true; si no, anota este envío.
 * Sin huella de visitante no frena (los topes por correo de cada formulario siguen valiendo).
 */
export async function visitanteFrenado(tipo: string, maximo: number, minutos = 60) {
  const quien = await visitante();
  if (await frenado(tipo, quien, maximo, minutos)) return true;
  await anotarIntento(tipo, quien);
  return false;
}

/** Limpieza diaria: los intentos viejos no sirven para nada. */
export async function limpiarIntentos() {
  await sql("delete from intentos where creado_el < now() - interval '2 days'");
}
