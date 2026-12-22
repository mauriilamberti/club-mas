import { aportePorId, confirmarAporte } from "@/lib/datos";
import { clubDeUsuarioMp, consultarPago, firmaWebhookValida, mercadoPagoActivo, repartoActivo } from "@/lib/mercadopago";

/**
 * Aviso de Mercado Pago (webhook). Puede llegar más de una vez y en cualquier orden:
 * siempre se consulta el pago a Mercado Pago y confirmar un aporte es idempotente.
 */
export async function POST(pedido: Request) {
  if (!mercadoPagoActivo()) return new Response("Mercado Pago no está configurado", { status: 503 });
  const url = new URL(pedido.url);
  const cuerpo = (await pedido.json().catch(() => ({}))) as { type?: string; user_id?: string | number; data?: { id?: string | number } };
  const tipo = cuerpo.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const pagoId = String(cuerpo.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (tipo !== "payment" || !pagoId) return Response.json({ ok: true });
  if (!firmaWebhookValida(pedido.headers, pagoId)) return new Response("Firma inválida", { status: 401 });

  // El pago se consulta con la cuenta que lo cobró y tiene que nombrar al aporte: un aviso inventado no confirma nada.
  // La cuenta sale del aporte que viaja en la dirección del aviso o, si no vino, del vendedor que informa Mercado Pago.
  let aporte = await aportePorId(url.searchParams.get("aporte") ?? "");
  let clubId = aporte?.clubId ?? null;
  if (clubId === null && repartoActivo()) clubId = await clubDeUsuarioMp(String(cuerpo.user_id ?? ""));
  if (clubId === null && repartoActivo()) return Response.json({ ok: true });

  const pago = await consultarPago(pagoId, clubId ?? 0);
  if (!pago?.aprobado) return Response.json({ ok: true });
  aporte ??= await aportePorId(pago.aporteId ?? "");
  if (aporte && aporte.medio === "mercadopago" && pago.aporteId === aporte.id && pago.monto >= aporte.monto && (clubId === null || aporte.clubId === clubId))
    await confirmarAporte(aporte.id, { mpPagoId: pago.id, comisionCobrada: pago.comision });
  return Response.json({ ok: true });
}
