import "server-only";
import { MODO_DEMO, urlBase } from "./config";
import { sql, sqlUno, usaBaseLocal } from "./db";
import { direccionVuelta, repartoActivo } from "./mercadopago";

export interface Paso {
  titulo: string;
  listo: boolean;
  /** Qué hay que hacer, o cómo quedó. */
  detalle: string;
}

export interface EntidadLista {
  id: number;
  nombre: string;
  usuario: boolean;
  cuenta: boolean;
  acuerdo: boolean;
  mercadoPago: boolean;
  proyecto: string | null;
}

/** Lo que tiene que estar hecho para recibir el primer proyecto real, con su estado de hoy. */
export async function estadoLanzamiento() {
  const [demo, real] = await Promise.all([
    sqlUno<{ n: number }>("select count(*)::int as n from miembros where email like '%@clubmas.demo'"),
    sqlUno<{ n: number }>("select count(*)::int as n from miembros where rol = 'admin' and activo and clave_hash is not null and email not like '%@clubmas.demo'"),
  ]);
  const hayEjemplos = (demo?.n ?? 0) > 0;
  const mp = process.env.MP_ACCESS_TOKEN ?? "";
  const base = urlBase();

  const sitio: Paso[] = [
    {
      titulo: "Base de datos propia",
      listo: !usaBaseLocal(),
      detalle: usaBaseLocal() ? "Falta DATABASE_URL: hoy los datos se guardan en una base de prueba que se borra." : "Conectada a Postgres.",
    },
    {
      titulo: "Dirección oficial del sitio",
      listo: Boolean(process.env.NEXT_PUBLIC_URL_BASE),
      detalle: process.env.NEXT_PUBLIC_URL_BASE ? base : `Falta NEXT_PUBLIC_URL_BASE. Hoy los enlaces de los correos salen con ${base}.`,
    },
    {
      titulo: "Firma de las sesiones",
      listo: Boolean(process.env.SESSION_SECRET),
      detalle: process.env.SESSION_SECRET
        ? "SESSION_SECRET está cargada. No la cambies después: las entidades tendrían que volver a conectar Mercado Pago."
        : "Falta SESSION_SECRET. Cargala antes de crear tu usuario y de que una entidad conecte Mercado Pago.",
    },
    {
      titulo: "Mercado Pago con reparto",
      listo: repartoActivo(),
      detalle: repartoActivo()
        ? `Activo. En la aplicación de Mercado Pago, la URL de redireccionamiento tiene que ser ${direccionVuelta()}`
        : `Faltan MP_CLIENT_ID y MP_CLIENT_SECRET, de la aplicación de Club + en Mercado Pago (modelo marketplace). URL de redireccionamiento: ${direccionVuelta()}. Sin esto, los proyectos reciben solo transferencias.`,
    },
    {
      titulo: "Avisos de Mercado Pago firmados",
      listo: Boolean(process.env.MP_WEBHOOK_SECRET),
      detalle: process.env.MP_WEBHOOK_SECRET ? "MP_WEBHOOK_SECRET está cargada." : `Falta MP_WEBHOOK_SECRET (la clave secreta de Webhooks en la aplicación de Mercado Pago; dirección de avisos: ${base}/api/mp/webhook).`,
    },
    {
      titulo: "Correos que salen de verdad",
      listo: Boolean(process.env.RESEND_API_KEY),
      detalle: process.env.RESEND_API_KEY ? "Resend está conectado." : "Falta RESEND_API_KEY y verificar clubmas.ar en Resend. Hoy los correos solo quedan anotados: nadie recibe constancias ni invitaciones.",
    },
    {
      titulo: "Correo de contacto",
      listo: Boolean(process.env.CORREO_CONTACTO && process.env.CORREO_RESPUESTA),
      detalle:
        process.env.CORREO_CONTACTO && process.env.CORREO_RESPUESTA
          ? `${process.env.CORREO_CONTACTO} en el sitio; las respuestas llegan a ${process.env.CORREO_RESPUESTA}.`
          : "Faltan CORREO_CONTACTO (el que se muestra en el sitio) y CORREO_RESPUESTA (adonde llegan las respuestas a los correos).",
    },
    {
      titulo: "Tareas diarias protegidas",
      listo: Boolean(process.env.CRON_SECRET),
      detalle: process.env.CRON_SECRET ? "CRON_SECRET está cargada." : "Falta CRON_SECRET: hoy cualquiera puede disparar los recordatorios diarios.",
    },
    {
      titulo: "Datos de ejemplo borrados y usuario propio",
      listo: !hayEjemplos && (real?.n ?? 0) > 0,
      detalle: hayEjemplos
        ? "Todavía están los clubes, proyectos y usuarios inventados. Se borran con el formulario de más abajo."
        : (real?.n ?? 0) > 0
          ? "No quedan datos de ejemplo y hay un usuario real del equipo."
          : "No hay ningún usuario real del equipo con clave.",
    },
    {
      titulo: "Modo demo apagado",
      listo: !MODO_DEMO,
      detalle: MODO_DEMO
        ? "Último paso: MODO_DEMO=false en Vercel y volver a desplegar. Saca el cartel de demo y los accesos sin clave, y deja que Google muestre el sitio."
        : "Apagado.",
    },
    {
      titulo: "Sin credenciales de prueba",
      listo: !mp.startsWith("TEST-"),
      detalle: mp.startsWith("TEST-") ? "MP_ACCESS_TOKEN es de prueba: quitala antes de recibir aportes reales." : "No hay credenciales de prueba de Mercado Pago cargadas.",
    },
  ];

  const entidades = hayEjemplos
    ? []
    : await sql<EntidadLista>(
        `select c.id, c.nombre,
           exists (select 1 from miembros m where m.club_id = c.id and m.activo and m.clave_hash is not null) as usuario,
           (coalesce(c.alias, '') <> '' and coalesce(c.cuit, '') <> '') as cuenta,
           (c.acuerdo_id is not null) as acuerdo,
           (c.mp_token is not null) as "mercadoPago",
           (select p.estado from proyectos p where p.club_id = c.id order by (p.estado = 'publicado') desc, p.creado_el desc limit 1) as proyecto
         from clubes c where not coalesce(c.suspendido, false) order by c.creado_el`,
      );

  return { sitio, entidades, hayEjemplos, faltan: sitio.filter((p) => !p.listo).length };
}
