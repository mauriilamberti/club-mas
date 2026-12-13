import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { urlBase } from "./config";

/**
 * Mercado Pago Checkout Pro.
 *
 * Sin MP_ACCESS_TOKEN el sitio usa una pantalla de pago simulado (/pago-simulado).
 * Con el token de PRUEBA de Mercado Pago se usa el checkout real en modo prueba,
 * y con el de producción se cobra de verdad: no cambia el código.
 *
 * Pendiente para producción: que cada club conecte su cuenta (OAuth) y cobrar la
 * comisión con marketplace_fee. Hoy todo se cobra con una sola cuenta.
 */

const API = "https://api.mercadopago.com";

export function mercadoPagoActivo() {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

interface Preferencia {
  aporteId: string;
  monto: number;
  titulo: string;
  email: string;
  nombre: string;
  apellido: string;
}

/** Crea la preferencia de pago y devuelve la dirección del checkout. */
export async function crearPreferencia(p: Preferencia) {
  const base = urlBase();
  const vuelta = `${base}/aportes/${p.aporteId}/gracias`;
  const cuerpo: Record<string, unknown> = {
    items: [{ id: p.aporteId, title: p.titulo, quantity: 1, unit_price: p.monto, currency_id: "ARS" }],
    payer: { email: p.email, name: p.nombre, surname: p.apellido },
    external_reference: p.aporteId,
    back_urls: { success: vuelta, pending: vuelta, failure: `${base}/aportes/${p.aporteId}/gracias?fallo=1` },
    statement_descriptor: "CLUB MAS",
  };
  // Mercado Pago solo acepta volver solo y recibir avisos en direcciones https públicas.
  if (base.startsWith("https://")) {
    cuerpo.auto_return = "approved";
    cuerpo.notification_url = `${base}/api/mp/webhook`;
  }
  const r = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new Error(`Mercado Pago rechazó la preferencia: ${r.status} ${await r.text()}`);
  const datos = (await r.json()) as { init_point: string; sandbox_init_point?: string };
  const prueba = process.env.MP_ACCESS_TOKEN!.startsWith("TEST-");
  return prueba && datos.sandbox_init_point ? datos.sandbox_init_point : datos.init_point;
}

/** Consulta un pago a Mercado Pago. Nunca se confía en lo que dice el navegador. */
export async function consultarPago(pagoId: string) {
  if (!/^\d+$/.test(pagoId)) return null;
  const r = await fetch(`${API}/v1/payments/${pagoId}`, {
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` },
    cache: "no-store",
  });
  if (!r.ok) return null;
  const p = (await r.json()) as { id: number; status: string; external_reference: string; transaction_amount: number };
  return { id: String(p.id), aprobado: p.status === "approved", aporteId: p.external_reference, monto: p.transaction_amount };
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
