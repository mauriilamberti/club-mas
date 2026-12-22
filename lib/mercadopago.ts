import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cifrar, descifrar, firmar, firmaValida } from "./claves";
import { MODO_DEMO, comisionDe, urlBase } from "./config";
import { sql, sqlUno } from "./db";

/**
 * Mercado Pago Checkout Pro.
 *
 * Hay tres formas de cobrar, según las variables cargadas:
 *
 * 1. Con reparto (MP_CLIENT_ID y MP_CLIENT_SECRET, de la aplicación de Club + en Mercado Pago):
 *    cada entidad conecta su cuenta desde su panel. El aporte entra a la cuenta de la entidad y
 *    Mercado Pago le pasa a Club + su comisión en el mismo pago (marketplace_fee). Una entidad
 *    que todavía no conectó su cuenta solo recibe transferencias. Es la forma para cobrar de verdad.
 * 2. Con una sola cuenta (solo MP_ACCESS_TOKEN): todo se cobra en esa cuenta. Sirve para probar
 *    el checkout con el token de PRUEBA.
 * 3. Sin nada: pago simulado, y solo en la demo.
 */

const API = "https://api.mercadopago.com";
const AUTORIZAR = "https://auth.mercadopago.com.ar/authorization";

export function repartoActivo() {
  return Boolean(process.env.MP_CLIENT_ID && process.env.MP_CLIENT_SECRET);
}

export function mercadoPagoActivo() {
  return repartoActivo() || Boolean(process.env.MP_ACCESS_TOKEN);
}

export type ModoDePago = "mercadopago" | "simulado" | "ninguno";

/** Cómo se cobra un aporte a esta entidad con el botón de pago. "ninguno": solo transferencia. */
export async function modoDePago(clubId: number): Promise<ModoDePago> {
  if (repartoActivo()) return (await cuentaDeClub(clubId)) ? "mercadopago" : "ninguno";
  if (process.env.MP_ACCESS_TOKEN) return "mercadopago";
  return MODO_DEMO ? "simulado" : "ninguno";
}

// ───────────────────────── Cuenta de cada entidad ─────────────────────────

interface RespuestaToken {
  access_token: string;
  refresh_token?: string;
  user_id: number | string;
  expires_in?: number;
}

async function pedirToken(datos: Record<string, string>) {
  const r = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: process.env.MP_CLIENT_ID, client_secret: process.env.MP_CLIENT_SECRET, ...datos }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Mercado Pago no entregó la credencial: ${r.status} ${await r.text()}`);
  return (await r.json()) as RespuestaToken;
}

async function guardarToken(clubId: number, t: RespuestaToken, nueva: boolean) {
  const segundos = t.expires_in ?? 15552000; // 180 días si Mercado Pago no lo informa
  await sql(
    `update clubes set mp_usuario_id = $2, mp_token = $3, mp_refresh = coalesce($4, mp_refresh),
       mp_token_vence = now() + $5::int * interval '1 second', mp_conectado_el = case when $6::boolean then now() else mp_conectado_el end
     where id = $1`,
    [clubId, String(t.user_id), cifrar(t.access_token), t.refresh_token ? cifrar(t.refresh_token) : null, segundos, nueva],
  );
}

const SEGUNDOS_ESTADO = 15 * 60; // el enlace para conectar vale 15 minutos

/** Dirección de Mercado Pago donde la entidad autoriza a Club + a cobrar en su nombre. */
export function enlaceConexion(clubId: number, miembroId: number) {
  const vence = Math.floor(Date.now() / 1000) + SEGUNDOS_ESTADO;
  const cuerpo = `${clubId}.${miembroId}.${vence}`;
  const estado = `${cuerpo}.${firmar(`mp-conectar:${cuerpo}`)}`;
  const q = new URLSearchParams({
    client_id: process.env.MP_CLIENT_ID ?? "",
    response_type: "code",
    platform_id: "mp",
    state: estado,
    redirect_uri: direccionVuelta(),
  });
  return `${AUTORIZAR}?${q}`;
}

/** Tiene que ser exactamente la "URL de redireccionamiento" cargada en la aplicación de Mercado Pago. */
export function direccionVuelta() {
  return `${urlBase()}/api/mp/vuelta`;
}

/** Lee el estado que vuelve de Mercado Pago. Null si fue alterado o venció. */
export function leerEstado(estado: string) {
  const [club, miembro, vence, firma] = estado.split(".");
  if (!club || !miembro || !vence || !firma) return null;
  if (!firmaValida(`mp-conectar:${club}.${miembro}.${vence}`, firma)) return null;
  if (Number(vence) < Date.now() / 1000) return null;
  return { clubId: Number(club), miembroId: Number(miembro) };
}

/** Cambia el código que devuelve Mercado Pago por la credencial de la entidad y la guarda. */
export async function conectarCuenta(clubId: number, codigo: string) {
  const t = await pedirToken({ grant_type: "authorization_code", code: codigo, redirect_uri: direccionVuelta() });
  await guardarToken(clubId, t, true);
  return String(t.user_id);
}

export async function desconectarCuenta(clubId: number) {
  await sql(
    "update clubes set mp_usuario_id = null, mp_token = null, mp_refresh = null, mp_token_vence = null, mp_conectado_el = null where id = $1",
    [clubId],
  );
}

interface FilaCuenta {
  id: number;
  mp_usuario_id: string | null;
  mp_token: string | null;
  mp_refresh: string | null;
  vence_pronto: boolean;
  conectado_el: string | null;
}

const SELECT_CUENTA = `select id, mp_usuario_id, mp_token, mp_refresh, mp_conectado_el as conectado_el,
  (mp_token_vence is not null and mp_token_vence < now() + interval '30 days') as vence_pronto from clubes`;

async function renovar(f: FilaCuenta) {
  const refresh = descifrar(f.mp_refresh);
  if (!refresh) return null;
  try {
    const t = await pedirToken({ grant_type: "refresh_token", refresh_token: refresh });
    await guardarToken(f.id, t, false);
    return t.access_token;
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** La cuenta conectada de una entidad, con su credencial lista para usar. Null si no conectó o hay que reconectar. */
export async function cuentaDeClub(clubId: number) {
  const f = await sqlUno<FilaCuenta>(`${SELECT_CUENTA} where id = $1`, [clubId]);
  if (!f?.mp_token || !f.mp_usuario_id) return null;
  let token = descifrar(f.mp_token);
  // La credencial dura 180 días: se renueva sola cuando le queda menos de un mes.
  if (token && f.vence_pronto) token = (await renovar(f)) ?? token;
  return token ? { usuarioId: f.mp_usuario_id, token, conectadoEl: f.conectado_el } : null;
}

/** Para mostrar en los paneles, sin tocar la credencial. */
export async function estadoCuenta(clubId: number) {
  const f = await sqlUno<FilaCuenta>(`${SELECT_CUENTA} where id = $1`, [clubId]);
  if (!f?.mp_token || !f.mp_usuario_id) return { conectada: false as const };
  return { conectada: true as const, usuarioId: f.mp_usuario_id, conectadoEl: f.conectado_el, legible: descifrar(f.mp_token) !== null };
}

/** La entidad que conectó esta cuenta de Mercado Pago. */
export async function clubDeUsuarioMp(usuarioId: string) {
  if (!/^\d+$/.test(usuarioId)) return null;
  const f = await sqlUno<{ id: number }>("select id from clubes where mp_usuario_id = $1 and mp_token is not null", [usuarioId]);
  return f?.id ?? null;
}

/** Tarea diaria: renueva las credenciales que están por vencer, aunque la entidad no reciba aportes esos días. */
export async function renovarCuentas() {
  if (!repartoActivo()) return 0;
  const filas = await sql<FilaCuenta>(`${SELECT_CUENTA} where mp_token is not null and mp_token_vence < now() + interval '30 days'`);
  let renovadas = 0;
  for (const f of filas) if (await renovar(f)) renovadas++;
  return renovadas;
}

// ───────────────────────── Cobro ─────────────────────────

/** Con qué credencial se cobra y se consulta un pago de esta entidad, y si lleva comisión de Club +. */
async function credencial(clubId: number) {
  if (repartoActivo()) {
    const cuenta = await cuentaDeClub(clubId);
    return cuenta ? { token: cuenta.token, reparto: true } : null;
  }
  return process.env.MP_ACCESS_TOKEN ? { token: process.env.MP_ACCESS_TOKEN, reparto: false } : null;
}

interface Preferencia {
  aporteId: string;
  clubId: number;
  monto: number;
  titulo: string;
  email: string;
  nombre: string;
  apellido: string;
}

/** Crea la preferencia de pago y devuelve la dirección del checkout. */
export async function crearPreferencia(p: Preferencia) {
  const c = await credencial(p.clubId);
  if (!c) throw new Error("La entidad no tiene Mercado Pago conectado.");
  const base = urlBase();
  const vuelta = `${base}/aportes/${p.aporteId}/gracias`;
  const cuerpo: Record<string, unknown> = {
    items: [{ id: p.aporteId, title: p.titulo, quantity: 1, unit_price: p.monto, currency_id: "ARS" }],
    payer: { email: p.email, name: p.nombre, surname: p.apellido },
    external_reference: p.aporteId,
    back_urls: { success: vuelta, pending: vuelta, failure: `${base}/aportes/${p.aporteId}/gracias?fallo=1` },
    statement_descriptor: "CLUB MAS",
  };
  // La comisión de Club + se separa en el mismo pago: es un monto en pesos, no un porcentaje.
  if (c.reparto) cuerpo.marketplace_fee = comisionDe(p.monto);
  // Mercado Pago solo acepta volver solo y recibir avisos en direcciones https públicas.
  if (base.startsWith("https://")) {
    cuerpo.auto_return = "approved";
    cuerpo.notification_url = `${base}/api/mp/webhook?aporte=${p.aporteId}`;
  }
  const r = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new Error(`Mercado Pago rechazó la preferencia: ${r.status} ${await r.text()}`);
  const datos = (await r.json()) as { init_point: string; sandbox_init_point?: string };
  const prueba = c.token.startsWith("TEST-");
  return prueba && datos.sandbox_init_point ? datos.sandbox_init_point : datos.init_point;
}

/**
 * Consulta un pago a Mercado Pago con la credencial de la entidad que lo cobró.
 * Nunca se confía en lo que dice el navegador.
 */
export async function consultarPago(pagoId: string, clubId: number) {
  if (!/^\d+$/.test(pagoId)) return null;
  const c = await credencial(clubId);
  if (!c) return null;
  const r = await fetch(`${API}/v1/payments/${pagoId}`, {
    headers: { Authorization: `Bearer ${c.token}` },
    cache: "no-store",
  });
  if (!r.ok) return null;
  const p = (await r.json()) as {
    id: number;
    status: string;
    external_reference: string;
    transaction_amount: number;
    fee_details?: { type: string; amount: number }[];
  };
  // Lo que Mercado Pago le pasó a Club + en este pago (0 si se cobró con una sola cuenta).
  const comision = Math.round((p.fee_details ?? []).filter((f) => f.type === "application_fee").reduce((s, f) => s + f.amount, 0));
  return { id: String(p.id), aprobado: p.status === "approved", aporteId: p.external_reference, monto: p.transaction_amount, comision };
}

/** Valida la firma del aviso (cabecera x-signature) si hay MP_WEBHOOK_SECRET. */
export function firmaWebhookValida(cabeceras: Headers, dataId: string) {
  const secreto = process.env.MP_WEBHOOK_SECRET;
  if (!secreto) return true;
  const partes = Object.fromEntries(
    (cabeceras.get("x-signature") ?? "").split(",").map((x) => x.trim().split("=") as [string, string]),
  );
  if (!partes.ts || !partes.v1) return false;
  const manifiesto = `id:${dataId.toLowerCase()};request-id:${cabeceras.get("x-request-id") ?? ""};ts:${partes.ts};`;
  const esperado = Buffer.from(createHmac("sha256", secreto).update(manifiesto).digest("hex"));
  const recibido = Buffer.from(partes.v1);
  return esperado.length === recibido.length && timingSafeEqual(esperado, recibido);
}
