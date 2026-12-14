import "server-only";
import { sql } from "./db";
import { enviarCorreo } from "./correo";
import { DIAS_PARA_RENDIR, urlBase } from "./config";
import { pesos } from "./formato";

/**
 * Avisos por correo a los usuarios de un club y al equipo de Club +, y los
 * recordatorios que se mandan solos. Cada recordatorio sale una sola vez.
 */

export async function avisarClub(clubId: number, asunto: string, cuerpo: string) {
  const usuarios = await sql<{ email: string }>(
    "select email from miembros where club_id = $1 and rol = 'club' and activo",
    [clubId],
  );
  for (const u of usuarios) await enviarCorreo(u.email, asunto, `${cuerpo}\n\nPanel del club: ${urlBase()}/panel`);
}

export async function avisarEquipo(asunto: string, cuerpo: string) {
  const equipo = await sql<{ email: string }>("select email from miembros where rol = 'admin' and activo");
  for (const u of equipo) await enviarCorreo(u.email, asunto, `${cuerpo}\n\nPanel de Club +: ${urlBase()}/admin`);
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
    await avisarClub(
      e.club_id,
      `${e.dias === 0 ? "Hoy vence" : e.dias === 1 ? "Queda 1 día" : `Quedan ${e.dias} días`}: faltan ${pesos(e.falta)} en "${e.titulo}"`,
      `La etapa ${e.numero} de "${e.titulo}" ${e.dias === 0 ? "vence hoy" : `vence en ${e.dias} día${e.dias === 1 ? "" : "s"}`} y faltan ${pesos(e.falta)} para la meta. ` +
        `Es el mejor momento para volver a compartir el proyecto: ${urlBase()}/proyectos/${e.slug}`,
    );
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
    await avisarClub(
      e.club_id,
      `Venció el plazo de la etapa ${e.numero} de "${e.titulo}"`,
      `La etapa ${e.numero} cerró con ${pesos(e.recaudado)}. Ahora toca comprar lo que alcance con lo recaudado y rendirlo desde Rendir, con el resumen de la compra y fotos.`,
    );
    const aportantes = await sql<{ email: string }>(
      "select distinct email from aportes where etapa_id = $1 and estado = 'confirmado' and email <> ''",
      [e.id],
    );
    for (const a of aportantes)
      await enviarCorreo(
        a.email,
        `Terminó el plazo de "${e.titulo}"`,
        `Terminó el plazo de la etapa ${e.numero} de "${e.titulo}" de ${e.club}. Se juntaron ${pesos(e.recaudado)}. ` +
          `El club compra lo que alcance con eso y lo rinde igual, con resumen de la compra y fotos. Te avisamos cuando esté.\n\nVer el proyecto: ${urlBase()}/proyectos/${e.slug}`,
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
    await avisarClub(
      d.club_id,
      d.n === 1 ? "Hay una transferencia esperando que la confirmes" : `Hay ${d.n} transferencias esperando que las confirmes`,
      `${d.n === 1 ? "Una persona transfirió" : `${d.n} personas transfirieron`} ${pesos(d.total)} en total hace más de dos días y todavía ${d.n === 1 ? "espera" : "esperan"} la confirmación. ` +
        `Hasta que no confirmes, ese aporte no suma a la barra. Revisalas en Aportes: ${urlBase()}/panel/aportes`,
    );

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
    await avisarClub(
      e.club_id,
      `Falta rendir la etapa ${e.numero} de "${e.titulo}"`,
      `${e.dias === 0 ? "Hoy vence el plazo" : `Quedan ${e.dias} día${e.dias === 1 ? "" : "s"}`} para rendir la etapa ${e.numero} de "${e.titulo}". ` +
        `Si el plazo pasa sin rendición, la página del proyecto lo va a mostrar. Cargala desde Rendir: ${urlBase()}/panel/rendir`,
    );
  const sinRendir = await sql<{ club_id: number; club: string; titulo: string; numero: number }>(
    `update etapas e set aviso_rendicion_vencida_el = now() ${cerradaSinRendir}
       and e.aviso_rendicion_vencida_el is null and ${venceRendir} < current_date
     returning p.club_id, (select nombre from clubes where id = p.club_id) as club, p.titulo, e.numero`,
  );
  for (const e of sinRendir) {
    await avisarClub(
      e.club_id,
      `Venció el plazo para rendir la etapa ${e.numero} de "${e.titulo}"`,
      `Pasaron los ${DIAS_PARA_RENDIR} días para rendir la etapa ${e.numero} de "${e.titulo}". La página del proyecto ya muestra que la rendición está atrasada. Cargala cuanto antes desde Rendir: ${urlBase()}/panel/rendir`,
    );
    await avisarEquipo(
      `Rendición atrasada: ${e.club}, etapa ${e.numero}`,
      `${e.club} no rindió la etapa ${e.numero} de "${e.titulo}" dentro de los ${DIAS_PARA_RENDIR} días. La página del proyecto ya lo muestra. Conviene llamarlos.`,
    );
  }

  return { porRendir: porRendir.length, sinRendir: sinRendir.length, porVencer: porVencer.length, vencidas: vencidas.length, demoradas: demoradas.reduce((s, d) => s + d.n, 0) };
}
