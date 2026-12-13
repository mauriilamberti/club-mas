import { firmar, firmaValida } from "./claves";
import { urlBase } from "./config";

/** Enlace con el que un usuario invitado define su clave. Vale 7 días y una sola vez. */
const DIAS = 7;

export function enlaceActivacion(miembroId: number) {
  const vence = Math.floor(Date.now() / 1000) + DIAS * 86400;
  return `${urlBase()}/activar?m=${miembroId}&v=${vence}&f=${firmar(`activar:${miembroId}.${vence}`)}`;
}

export function activacionValida(m: string, v: string, f: string) {
  if (!/^\d+$/.test(m) || !/^\d+$/.test(v) || !f) return false;
  return firmaValida(`activar:${m}.${v}`, f) && Number(v) > Date.now() / 1000;
}
