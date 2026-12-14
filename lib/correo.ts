import "server-only";
import { sql } from "./db";
import { firmar } from "./claves";
import { urlBase } from "./config";

/**
 * Manda un correo. Siempre queda registrado en la tabla "correos" (se ve en el
 * panel de Club +). Si hay RESEND_API_KEY además sale de verdad por Resend.
 */
export async function enviarCorreo(para: string, asunto: string, cuerpo: string, opciones: { siempre?: boolean } = {}) {
  if (!para || !para.includes("@")) return;
  // La baja corta las novedades. Lo que la persona necesita sí o sí (su constancia, un rechazo) se manda igual.
  if (!opciones.siempre) {
    const baja = await sql("select 1 from bajas_correo where email = $1", [para.toLowerCase()]);
    if (baja.length) return;
  }

  const texto = `${cuerpo}\n\n—\nClub +\nSi no querés recibir más avisos: ${enlaceBaja(para)}`;
  let enviado = false;
  const clave = process.env.RESEND_API_KEY;
  // Las direcciones de ejemplo no existen: nunca se intenta mandarles.
  if (clave && !para.endsWith(".demo")) {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.CORREO_REMITENTE ?? "Club + <onboarding@resend.dev>",
          to: [para],
          subject: asunto,
          text: texto,
        }),
      });
      enviado = r.ok;
      if (!r.ok) console.error("Resend rechazó el correo:", r.status, await r.text());
    } catch (error) {
      console.error("No se pudo mandar el correo:", error);
    }
  }
  await sql("insert into correos (para, asunto, cuerpo, enviado) values ($1, $2, $3, $4)", [
    para,
    asunto,
    texto,
    enviado,
  ]);
}

export function enlaceBaja(email: string) {
  const e = email.toLowerCase();
  return `${urlBase()}/baja?c=${encodeURIComponent(e)}&f=${firmar("baja:" + e)}`;
}
