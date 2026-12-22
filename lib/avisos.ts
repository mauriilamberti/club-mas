import { limpiarIntentos } from "./frenos";
import { renovarCuentas } from "./mercadopago";
import "server-only";
import { sql } from "./db";
import { enviarCorreo } from "./correo";
import { DIAS_PARA_RENDIR } from "./config";
import * as plantillas from "./plantillas";
import type { Correo } from "./plantillas";

/**
 * Avisos por correo a los usuarios de un club y al equipo de Club +, y los
 * recordatorios que se mandan solos. Cada recordatorio sale una sola vez.
 */

export async function avisarClub(clubId: number, correo: Correo) {
  const usuarios = await sql<{ email: string }>(
    "select email from miembros where club_id = $1 and rol = 'club' and activo",
    [clubId],
  );
  for (const u of usuarios) await enviarCorreo(u.email, correo);
}

export async function avisarEquipo(correo: Correo) {
  const equipo = await sql<{ email: string }>("select email from miembros where rol = 'admin' and activo");
  for (const u of equipo) await enviarCorreo(u.email, correo);
}

/** Días antes del vencimiento en que se avisa al club. */
const DIAS_AVISO = 5;
/** Horas que puede esperar una transferencia antes de recordársela al club. */
const HORAS_RECORDATORIO = 48;

/**
 * Tareas que corren solas: una vez por día desde /api/tareas y también al abrir el tablero.
 * Se pueden correr las veces que haga falta: cada aviso queda marcado y no se repite.
 */
export async function tareasProgramadas() {
  // Aportes que alguien empezó y no terminó: se borran a los 7 días, con sus datos personales.
  await sql("delete from aportes where estado = 'iniciado' and creado_el < now() - interval '7 days'");
  await limpiarIntentos();
  const cuentasRenovadas = await renovarCuentas();

  // Etapas a punto de vencer sin llegar a la meta.
  const porVencer = await sql<{ club_id: number; titulo: string; slug: string; numero: number; dias: number; falta: number }>(
    `update etapas e set aviso_por_vencer_el = now()
     from proyectos p
     where p.id = e.proyecto_id and p.estado = 'publicado' and e.estado = 'en_curso' and e.aviso_por_vencer_el is null
       and e.fecha_limite between current_date and current_date + ${DIAS_AVISO}
     returning p.club_id, p.titulo, p.slug, e.numero, (e.fecha_limite - current_date)::int as dias,
       (e.meta - e.arrastre - coalesce((select sum(monto) from aportes where etapa_id = e.id and estado = 'confirmado'), 0))::int as falta`,
  );
  for (const e of porVencer) {
    if (e.falta <= 0) continue;
    await avisarClub(e.club_id, plantillas.etapaPorVencer({ proyecto: e.titulo, numero: e.numero, dias: e.dias, falta: e.falta, slug: e.slug }));
  }

  // Etapas que vencieron sin llegar a la meta: se avisa al club y a quienes aportaron.
  const vencidas = await sql<{ id: number; club_id: number; club: string; titulo: string; slug: string; numero: number; recaudado: number }>(
    `update etapas e set aviso_vencida_el = now()
     from proyectos p join clubes c on c.id = p.club_id
     where p.id = e.proyecto_id and p.estado in ('publicado', 'pausado') and e.estado = 'en_curso'
       and e.aviso_vencida_el is null and e.fecha_limite < current_date
     returning e.id, p.club_id, c.nombre as club, p.titulo, p.slug, e.numero,
       (e.arrastre + coalesce((select sum(monto) from aportes where etapa_id = e.id and estado = 'confirmado'), 0))::int as recaudado`,
  );
  for (const e of vencidas) {
    await avisarClub(e.club_id, plantillas.etapaVencida({ proyecto: e.titulo, numero: e.numero, recaudado: e.recaudado }));
    const aportantes = await sql<{ email: string }>(
      "select distinct email from aportes where etapa_id = $1 and estado = 'confirmado' and email <> ''",
      [e.id],
    );
    for (const a of aportantes)
      await enviarCorreo(
        a.email,
        plantillas.plazoTerminado({ entidad: e.club, proyecto: e.titulo, numero: e.numero, recaudado: e.recaudado, slug: e.slug }),
      );
  }

  // Transferencias con comprobante que el club todavía no revisó.
  const demoradas = await sql<{ club_id: number; n: number; total: number }>(
    `with marcadas as (
       update aportes a set recordado_el = now()
       where a.estado = 'pendiente' and a.recordado_el is null
         and a.creado_el < now() - interval '${HORAS_RECORDATORIO} hours'
       returning a.etapa_id, a.monto)
     select p.club_id, count(*)::int as n, sum(m.monto)::int as total
     from marcadas m join etapas e on e.id = m.etapa_id join proyectos p on p.id = e.proyecto_id
     group by p.club_id`,
  );
  for (const d of demoradas)
    await avisarClub(d.club_id, plantillas.transferenciasDemoradas({ n: d.n, total: d.total }));

  // Etapas cerradas sin rendir: recordatorio cuando quedan 10 días y aviso cuando se pasa el plazo.
  const cerradaSinRendir = `
     from proyectos p
     where p.id = e.proyecto_id and p.estado in ('publicado', 'pausado')
       and (e.estado = 'completa' or (e.estado = 'en_curso' and e.fecha_limite < current_date))
       and not exists (select 1 from rendiciones r where r.etapa_id = e.id and r.estado in ('en_revision', 'aprobada'))`;
  const venceRendir = `coalesce(e.cerrada_el::date, e.fecha_limite) + ${DIAS_PARA_RENDIR}`;
  const porRendir = await sql<{ club_id: number; titulo: string; numero: number; dias: number }>(
    `update etapas e set aviso_rendir_el = now() ${cerradaSinRendir}
       and e.aviso_rendir_el is null and ${venceRendir} between current_date and current_date + 10
     returning p.club_id, p.titulo, e.numero, (${venceRendir} - current_date)::int as dias`,
  );
  for (const e of porRendir)
    await avisarClub(e.club_id, plantillas.faltaRendir({ proyecto: e.titulo, numero: e.numero, dias: e.dias }));
  const sinRendir = await sql<{ club_id: number; club: string; titulo: string; numero: number }>(
    `update etapas e set aviso_rendicion_vencida_el = now() ${cerradaSinRendir}
       and e.aviso_rendicion_vencida_el is null and ${venceRendir} < current_date
     returning p.club_id, (select nombre from clubes where id = p.club_id) as club, p.titulo, e.numero`,
  );
  for (const e of sinRendir) {
    await avisarClub(e.club_id, plantillas.rendicionVencida({ proyecto: e.titulo, numero: e.numero }));
    await avisarEquipo(plantillas.equipoRendicionAtrasada({ entidad: e.club, proyecto: e.titulo, numero: e.numero }));
  }

  return { porRendir: porRendir.length, sinRendir: sinRendir.length, porVencer: porVencer.length, vencidas: vencidas.length, demoradas: demoradas.reduce((s, d) => s + d.n, 0), cuentasRenovadas };
}
