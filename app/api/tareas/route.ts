import { tareasProgramadas } from "@/lib/avisos";

/**
 * Tareas diarias: recordatorios y limpieza. La llama el programador de Vercel (vercel.json).
 * Si está definida CRON_SECRET, solo responde a quien la presenta; las tareas igual son
 * repetibles: cada aviso sale una sola vez.
 */
export async function GET(pedido: Request) {
  const secreto = process.env.CRON_SECRET;
  if (secreto && pedido.headers.get("authorization") !== `Bearer ${secreto}`)
    return new Response("No autorizado", { status: 401 });
  return Response.json(await tareasProgramadas());
}
