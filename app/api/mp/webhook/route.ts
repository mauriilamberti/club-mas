import { aportePorId, confirmarAporte } from "@/lib/datos";
import { consultarPago, firmaWebhookValida, mercadoPagoActivo } from "@/lib/mercadopago";

/**
 * Aviso de Mercado Pago (webhook). Puede llegar más de una vez y en cualquier orden:
 * siempre se consulta el pago a Mercado Pago y confirmar un aporte es idempotente.
 */
export async function POST(pedido: Request) {
  if (!mercadoPagoActivo()) return new Response("Mercado Pago no está configurado", { status: 503 });
  const url = new URL(pedido.url);
  const cuerpo = (await pedido.json().catch(() => ({}))) as { type?: string; data?: { id?: string | number } };
  const tipo = cuerpo.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const pagoId = String(cuerpo.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (tipo !== "payment" || !pagoId) return Response.json({ ok: true });
  if (!firmaWebhookValida(pedido.headers, pagoId)) return new Response("Firma inválida", { status: 401 });

  const pago = await consultarPago(pagoId);
  if (pago?.aprobado) {
    const aporte = await aportePorId(pago.aporteId ?? "");
    if (aporte && pago.monto >= aporte.monto) await confirmarAporte(aporte.id, { mpPagoId: pago.id });
  }
  return Response.json({ ok: true });
}
