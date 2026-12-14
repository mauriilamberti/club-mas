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

/**
 * Enlace para elegir una clave nueva. Vale 1 hora y deja de servir apenas la clave cambia,
 * porque la firma incluye la clave guardada en ese momento.
 */
export function enlaceRecuperacion(miembroId: number, claveHash: string | null) {
  const vence = Math.floor(Date.now() / 1000) + 3600;
  return `${urlBase()}/activar?r=1&m=${miembroId}&v=${vence}&f=${firmar(`recuperar:${miembroId}.${vence}.${claveHash ?? ""}`)}`;
}

export function recuperacionValida(m: string, v: string, f: string, claveHash: string | null) {
  if (!/^\d+$/.test(m) || !/^\d+$/.test(v) || !f) return false;
  return firmaValida(`recuperar:${m}.${v}.${claveHash ?? ""}`, f) && Number(v) > Date.now() / 1000;
}
