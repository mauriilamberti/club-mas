import "server-only";
import { sql } from "./db";
import { firmar } from "./claves";
import { urlBase } from "./config";
import { armarHtml, armarTexto, type Correo } from "./plantillas";

/** Quién firma los correos. El dominio tiene que estar verificado en Resend. */
const REMITENTE = process.env.CORREO_REMITENTE ?? "Club + <avisos@clubmas.ar>";

/**
 * Manda un correo armado con una plantilla de lib/plantillas.ts. Siempre queda
 * registrado en la tabla "correos" (se ve en el panel de Club +). Si hay
 * RESEND_API_KEY además sale de verdad por Resend, con diseño y en texto.
 */
export async function enviarCorreo(para: string, correo: Correo) {
  if (!para || !para.includes("@")) return;
  // La baja corta las novedades. Lo que la persona necesita sí o sí (su constancia, un rechazo) se manda igual.
  if (!correo.siempre) {
    const baja = await sql("select 1 from bajas_correo where email = $1", [para.toLowerCase()]);
    if (baja.length) return;
  }

  const baja = enlaceBaja(para);
  const texto = armarTexto(correo, baja);
  const html = armarHtml(correo, baja);
  let enviado = false;
  const clave = process.env.RESEND_API_KEY;
  // Las direcciones de ejemplo no existen: nunca se intenta mandarles.
  if (clave && !para.endsWith(".demo")) {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: REMITENTE,
          to: [para],
          subject: correo.asunto,
          text: texto,
          html,
          // Si las respuestas tienen que llegar a otra casilla (por ejemplo, la de contacto).
          ...(process.env.CORREO_RESPUESTA ? { reply_to: process.env.CORREO_RESPUESTA } : {}),
        }),
      });
      enviado = r.ok;
      if (!r.ok) console.error("Resend rechazó el correo:", r.status, await r.text());
    } catch (error) {
      console.error("No se pudo mandar el correo:", error);
    }
  }
  await sql("insert into correos (para, asunto, cuerpo, html, enviado) values ($1, $2, $3, $4, $5)", [
    para,
    correo.asunto,
    texto,
    html,
    enviado,
  ]);
}

export function enlaceBaja(email: string) {
  const e = email.toLowerCase();
  return `${urlBase()}/baja?c=${encodeURIComponent(e)}&f=${firmar("baja:" + e)}`;
}
