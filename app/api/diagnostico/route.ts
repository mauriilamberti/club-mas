import { tareasProgramadas } from "@/lib/avisos";
import { etapasPorVencer, proyectosEnRevision, rendicionesAtrasadas, rendicionesEnRevision, resumenPorClub, tablero } from "@/lib/datos";
import { sql } from "@/lib/db";
import { consultasNuevas } from "@/lib/servicios";
import { miembroActual } from "@/lib/sesion";

/**
 * Estado de la base, solo para el equipo de Club +: cuánto tarda cada consulta del tablero
 * y qué está pasando del lado de Postgres. No muestra datos de personas ni claves.
 */
export async function GET() {
  const m = await miembroActual();
  if (m?.rol !== "admin") return new Response("No autorizado", { status: 401 });

  const pasos: Record<string, unknown> = {};
  const medir = async (nombre: string, f: () => Promise<unknown>) => {
    const t0 = Date.now();
    try {
      const r = await f();
      pasos[nombre] = { ms: Date.now() - t0, filas: Array.isArray(r) ? r.length : undefined };
      return r;
    } catch (error) {
      const e = error as { message?: string; code?: string };
      pasos[nombre] = { ms: Date.now() - t0, error: String(e?.message ?? error).slice(0, 300), codigo: e?.code };
      return null;
    }
  };

  let conexion: Record<string, unknown> = {};
  try {
    const u = new URL(process.env.DATABASE_URL ?? "");
    conexion = { puerto: u.port, pooler: u.hostname.includes("pooler"), region: process.env.VERCEL_REGION };
  } catch {
    conexion = { baseLocal: true };
  }

  const ajustes = await medir("ajustes", () =>
    sql("select current_setting('statement_timeout') as statement_timeout, current_setting('lock_timeout') as lock_timeout, current_setting('max_connections') as max_connections"),
  );
  const actividad = await medir("actividad", () =>
    sql(
      `select state, wait_event_type, wait_event, extract(epoch from now() - query_start)::int as segundos, left(query, 90) as consulta
       from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() and state <> 'idle'
       order by query_start limit 20`,
    ),
  );
  const conexiones = await medir("conexiones", () =>
    sql("select state, count(*)::int as n from pg_stat_activity where datname = current_database() group by state"),
  );
  const bloqueos = await medir("bloqueos", () => sql("select count(*)::int as esperando from pg_locks where not granted"));

  await medir("tareasProgramadas", tareasProgramadas);
  await medir("proyectosEnRevision", proyectosEnRevision);
  await medir("rendicionesEnRevision", rendicionesEnRevision);
  await medir("resumenPorClub", resumenPorClub);
  await medir("tablero", tablero);
  await medir("etapasPorVencer", () => etapasPorVencer());
  await medir("rendicionesAtrasadas", rendicionesAtrasadas);
  await medir("consultasNuevas", consultasNuevas);

  return Response.json({ conexion, ajustes, actividad, conexiones, bloqueos, pasos });
}
