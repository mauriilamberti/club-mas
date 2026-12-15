import { DIAS_PARA_RENDIR, DIAS_POR_ETAPA, urlBase } from "./config";
import { fechaLarga, pesos } from "./formato";

/**
 * Todas las plantillas de correo de Club +, en un solo lugar.
 * Cada plantilla devuelve las piezas del correo (título, párrafos, datos, botón)
 * y el diseño de marca se arma una sola vez en armarHtml. Para cambiar un texto
 * se toca acá; para cambiar el aspecto de todos, armarHtml.
 */

export interface Correo {
  asunto: string;
  /** Título grande dentro del correo. */
  titulo: string;
  /** "Hola Ana:" */
  saludo?: string;
  parrafos: string[];
  /** Tabla de datos: constancia, resumen. */
  datos?: [string, string][];
  /** Recuadro con lo que escribió otra persona: un motivo, las observaciones. */
  destacado?: { rotulo: string; texto: string };
  boton?: { texto: string; url: string };
  /** Texto chico debajo del botón. */
  cierre?: string;
  /** Se manda aunque la persona se haya dado de baja de las novedades. */
  siempre?: boolean;
}

const MARINO = "#0b1628";
const AZUL = "#0b74d1";
const TEXTO_2 = "#4a5568";
const LINEA = "#e3e8f0";
const FONDO = "#f4f6fa";
const FUENTE = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const dias = (n: number) => `${n} día${n === 1 ? "" : "s"}`;

/** El correo con el diseño de marca. Tablas y estilos en línea: es lo que entienden Gmail y Outlook. */
export function armarHtml(c: Correo, enlaceBaja: string) {
  const p = (t: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#1f2a3a;">${esc(t).replace(/\n/g, "<br>")}</p>`;
  const datos = c.datos?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;border-top:1px solid ${LINEA};">${c.datos
        .map(
          ([k, v]) =>
            `<tr><td style="padding:10px 0;border-bottom:1px solid ${LINEA};font-size:14px;color:${TEXTO_2};">${esc(k)}</td>` +
            `<td align="right" style="padding:10px 0;border-bottom:1px solid ${LINEA};font-size:15px;font-weight:600;color:${MARINO};">${esc(v)}</td></tr>`,
        )
        .join("")}</table>`
    : "";
  const destacado = c.destacado
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;"><tr>` +
      `<td style="background:${FONDO};border-left:3px solid ${AZUL};border-radius:6px;padding:14px 16px;">` +
      `<div style="font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${TEXTO_2};margin-bottom:4px;">${esc(c.destacado.rotulo)}</div>` +
      `<div style="font-size:15px;line-height:1.5;color:#1f2a3a;">${esc(c.destacado.texto).replace(/\n/g, "<br>")}</div></td></tr></table>`
    : "";
  const boton = c.boton
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr>` +
      `<td style="background:${AZUL};border-radius:10px;">` +
      `<a href="${esc(c.boton.url)}" style="display:inline-block;padding:13px 24px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;">${esc(c.boton.texto)}</a>` +
      `</td></tr></table>` +
      `<p style="margin:0 0 16px;font-size:12px;line-height:1.5;color:${TEXTO_2};">Si el botón no abre, copiá este enlace en el navegador:<br><a href="${esc(c.boton.url)}" style="color:${AZUL};word-break:break-all;">${esc(c.boton.url)}</a></p>`
    : "";
  const cierre = c.cierre ? `<p style="margin:0 0 4px;font-size:14px;line-height:1.5;color:${TEXTO_2};">${esc(c.cierre)}</p>` : "";

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(c.asunto)}</title>
</head>
<body style="margin:0;padding:0;background:${FONDO};font-family:${FUENTE};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(c.parrafos[0] ?? "")}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${FONDO};">
<tr><td align="center" style="padding:28px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:0 6px 18px;">
<a href="${esc(urlBase())}" style="text-decoration:none;font-size:28px;font-weight:800;letter-spacing:-.03em;color:${MARINO};">club<span style="color:${AZUL};">&nbsp;+</span></a>
</td></tr>
<tr><td style="background:#ffffff;border:1px solid ${LINEA};border-radius:14px;padding:30px 28px 22px;">
<h1 style="margin:0 0 18px;font-size:23px;line-height:1.25;letter-spacing:-.01em;color:${MARINO};">${esc(c.titulo)}</h1>
${c.saludo ? p(c.saludo) : ""}${c.parrafos.map(p).join("")}${datos}${destacado}${boton}${cierre}
</td></tr>
<tr><td style="padding:18px 6px 0;font-size:12px;line-height:1.6;color:${TEXTO_2};">
<strong style="color:${MARINO};">Club +</strong> · Entre todos somos más club.<br>
<a href="${esc(urlBase())}" style="color:${TEXTO_2};">${esc(urlBase().replace(/^https?:\/\//, ""))}</a> ·
<a href="${esc(enlaceBaja)}" style="color:${TEXTO_2};">No quiero recibir más avisos</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/** La versión de solo texto: va junto con la otra, para lectores que no muestran diseño. */
export function armarTexto(c: Correo, enlaceBaja: string) {
  const partes = [c.saludo, ...c.parrafos];
  if (c.datos?.length) partes.push(c.datos.map(([k, v]) => `${k}: ${v}`).join("\n"));
  if (c.destacado) partes.push(`${c.destacado.rotulo}: ${c.destacado.texto}`);
  if (c.boton) partes.push(`${c.boton.texto}: ${c.boton.url}`);
  if (c.cierre) partes.push(c.cierre);
  return `${partes.filter(Boolean).join("\n\n")}\n\n—\nClub +\nSi no querés recibir más avisos: ${enlaceBaja}`;
}

const proyecto = (slug: string) => `${urlBase()}/proyectos/${slug}`;
const panel = (ruta = "") => `${urlBase()}/panel${ruta}`;
const admin = (ruta = "") => `${urlBase()}/admin${ruta}`;

// ───────────────────────── Para quienes aportan ─────────────────────────

export function constancia(d: {
  nombre: string;
  apellido: string;
  dni: string;
  monto: number;
  medio: string;
  codigo: string;
  proyecto: string;
  slug: string;
  entidad: string;
  socio: boolean;
}): Correo {
  const datos: [string, string][] = [
    ["Monto", pesos(d.monto)],
    ["Proyecto", d.proyecto],
    ["Para", d.entidad],
    ["Aportante", `${d.nombre} ${d.apellido}`.trim()],
  ];
  if (d.dni) datos.push(["DNI", d.dni]);
  datos.push(["Medio", d.medio], ["Código", d.codigo]);
  return {
    asunto: `Constancia de tu aporte a ${d.entidad}`,
    titulo: "Gracias, tu aporte ya suma",
    saludo: `Hola ${d.nombre}:`,
    parrafos: [
      `Recibimos tu aporte de ${pesos(d.monto)} para "${d.proyecto}" de ${d.entidad}. Este correo es tu constancia.`,
    ],
    datos,
    boton: { texto: "Seguir el avance", url: proyecto(d.slug) },
    cierre: d.socio
      ? `Con este aporte ya sos parte de Club + Socios. Tu credencial y los beneficios están en ${urlBase()}/socios`
      : undefined,
    siempre: true,
  };
}

export function comprobanteRecibido(d: { nombre: string; monto: number; proyecto: string; entidad: string; slug: string }): Correo {
  return {
    asunto: `Recibimos tu comprobante para ${d.entidad}`,
    titulo: "Recibimos tu comprobante",
    saludo: `Hola ${d.nombre}:`,
    parrafos: [
      `Nos llegó el comprobante de tu transferencia de ${pesos(d.monto)} para "${d.proyecto}" de ${d.entidad}.`,
      `Ahora ${d.entidad} revisa que la plata haya entrado a su cuenta. Cuando la confirme te mandamos la constancia y tu aporte empieza a sumar en la barra del proyecto.`,
    ],
    boton: { texto: "Ver el proyecto", url: proyecto(d.slug) },
    siempre: true,
  };
}

export function transferenciaRechazada(d: { nombre: string; monto: number; proyecto: string; entidad: string; motivo: string; slug: string }): Correo {
  return {
    asunto: `No pudimos confirmar tu transferencia a ${d.entidad}`,
    titulo: "No pudimos confirmar tu transferencia",
    saludo: `Hola ${d.nombre}:`,
    parrafos: [
      `${d.entidad} revisó tu transferencia de ${pesos(d.monto)} para "${d.proyecto}" y no la pudo confirmar.`,
      "Si la plata salió de tu cuenta, respondé este correo con el comprobante y lo revisamos.",
    ],
    destacado: { rotulo: "Motivo", texto: d.motivo },
    boton: { texto: "Volver a intentarlo", url: proyecto(d.slug) },
    siempre: true,
  };
}

export function aporteAnulado(d: { nombre: string; monto: number; proyecto: string; entidad: string; motivo: string }): Correo {
  return {
    asunto: `Tu aporte a ${d.entidad} fue anulado`,
    titulo: "Tu aporte fue anulado",
    saludo: `Hola ${d.nombre}:`,
    parrafos: [
      `El equipo de Club + anuló tu aporte de ${pesos(d.monto)} para "${d.proyecto}" de ${d.entidad}. Ya no figura en el proyecto.`,
      "Si no esperabas este aviso o tenés alguna duda, respondé este correo y lo vemos.",
    ],
    destacado: d.motivo ? { rotulo: "Motivo", texto: d.motivo } : undefined,
    siempre: true,
  };
}

export function etapaCompletaAportante(d: { entidad: string; proyecto: string; numero: number; slug: string }): Correo {
  return {
    asunto: `Llegamos: la etapa ${d.numero} de "${d.proyecto}" está completa`,
    titulo: "Llegamos a la meta",
    parrafos: [
      `Gracias a vos y a otras personas, ${d.entidad} juntó lo que hacía falta para la etapa ${d.numero} de "${d.proyecto}".`,
      "Ahora toca comprar. En unos días te mostramos las fotos y la rendición, con cuánto se juntó y en qué se gastó.",
    ],
    boton: { texto: "Ver el proyecto", url: proyecto(d.slug) },
  };
}

export function rendicionPublicada(d: { entidad: string; proyecto: string; numero: number; slug: string }): Correo {
  return {
    asunto: "Ya se compró: mirá en qué se usó tu aporte",
    titulo: "Mirá en qué se usó tu aporte",
    parrafos: [
      `${d.entidad} ya compró lo de la etapa ${d.numero} de "${d.proyecto}".`,
      "Te mostramos cuánto se juntó, cuánto se gastó y las fotos de cómo quedó.",
    ],
    boton: { texto: "Ver la rendición y las fotos", url: `${proyecto(d.slug)}/rendicion/${d.numero}` },
  };
}

export function plazoTerminado(d: { entidad: string; proyecto: string; numero: number; recaudado: number; slug: string }): Correo {
  return {
    asunto: `Terminó el plazo de "${d.proyecto}"`,
    titulo: "Terminó el plazo de la etapa",
    parrafos: [
      `Terminó el plazo de la etapa ${d.numero} de "${d.proyecto}" de ${d.entidad}. Se juntaron ${pesos(d.recaudado)}.`,
      "Con eso se compra lo que alcance y se rinde igual, con resumen de la compra y fotos. Te avisamos cuando esté.",
    ],
    boton: { texto: "Ver el proyecto", url: proyecto(d.slug) },
  };
}

export function cambioCompetencia(d: {
  entidad: string;
  proyecto: string;
  anterior: string;
  competencia: string;
  lugar: string;
  nota: string;
  slug: string;
}): Correo {
  return {
    asunto: `Cambio en "${d.proyecto}": la plata pasa a otra competencia`,
    titulo: "Cambió la competencia",
    parrafos: [
      `${d.entidad} no va a competir en ${d.anterior || "la competencia prevista"}.`,
      `Lo que se juntó se usa para su próxima competencia: ${d.competencia}${d.lugar ? `, en ${d.lugar}` : ""}. Se rinde igual, con resumen de los gastos y fotos.`,
    ],
    destacado: d.nota ? { rotulo: "Qué pasó", texto: d.nota } : undefined,
    boton: { texto: "Ver el proyecto", url: proyecto(d.slug) },
  };
}

export function proyectoCanceladoAportante(d: { entidad: string; proyecto: string; motivo: string; slug: string }): Correo {
  return {
    asunto: `"${d.proyecto}" no va a seguir`,
    titulo: "El proyecto no va a seguir",
    parrafos: [
      `"${d.proyecto}" de ${d.entidad} fue cancelado y ya no recibe aportes.`,
      "Lo que se juntó hasta hoy se usa para comprar lo que alcance y se rinde igual, con resumen de la compra y fotos. Te avisamos cuando esté.",
    ],
    destacado: d.motivo ? { rotulo: "Motivo", texto: d.motivo } : undefined,
    boton: { texto: "Ver el proyecto", url: proyecto(d.slug) },
  };
}

export const ASUNTO_ACCESO_SOCIO = "Tu credencial de Club + Socios";

export function accesoSocio(d: { enlace: string }): Correo {
  return {
    asunto: ASUNTO_ACCESO_SOCIO,
    titulo: "Tu credencial de Club + Socios",
    saludo: "Hola:",
    parrafos: ["Con este botón entrás a tu credencial y a los beneficios de Club + Socios. Vale una hora."],
    boton: { texto: "Entrar a mi credencial", url: d.enlace },
    cierre: "Si no lo pediste vos, no hace falta que hagas nada.",
  };
}

// ───────────────────────── Para clubes y deportistas ─────────────────────────

export function invitacionEntidad(d: { nombre: string; entidad: string; enlace: string }): Correo {
  return {
    asunto: `Te invitaron al panel de ${d.entidad} en Club +`,
    titulo: "Bienvenido a Club +",
    saludo: `Hola ${d.nombre}:`,
    parrafos: [
      `El equipo de Club + te sumó como usuario de ${d.entidad}.`,
      "Desde el panel cargás el proyecto, confirmás las transferencias, rendís cada compra y compartís el avance. Para entrar, primero elegí tu clave. El enlace vale 7 días.",
    ],
    boton: { texto: "Elegir mi clave", url: d.enlace },
  };
}

export function invitacionReenviada(d: { nombre: string; enlace: string }): Correo {
  return {
    asunto: "Tu invitación al panel de Club +",
    titulo: "Tu invitación al panel",
    saludo: `Hola ${d.nombre}:`,
    parrafos: ["Te reenviamos la invitación. Para entrar al panel primero elegí tu clave. El enlace vale 7 días."],
    boton: { texto: "Elegir mi clave", url: d.enlace },
    siempre: true,
  };
}

export function claveNueva(d: { nombre: string; enlace: string }): Correo {
  return {
    asunto: "Elegí una clave nueva para Club +",
    titulo: "Elegí una clave nueva",
    saludo: `Hola ${d.nombre}:`,
    parrafos: ["Con este botón elegís una clave nueva. Vale una hora y sirve una sola vez."],
    boton: { texto: "Elegir una clave nueva", url: d.enlace },
    cierre: "Si no lo pediste vos, no hace falta que hagas nada: tu clave sigue igual.",
  };
}

export function proyectoPublicado(d: { proyecto: string; slug: string }): Correo {
  return {
    asunto: `Tu proyecto "${d.proyecto}" ya está publicado`,
    titulo: "Tu proyecto ya está publicado",
    parrafos: [
      `Club + aprobó "${d.proyecto}" y ya recibe aportes. La etapa 1 tiene ${DIAS_POR_ETAPA} días.`,
      "Los primeros días son los que más pesan: compartilo ahora desde Compartir, en el panel, con la imagen ya armada para historias y estados.",
    ],
    boton: { texto: "Ver la página del proyecto", url: proyecto(d.slug) },
  };
}

export function proyectoDevuelto(d: { proyecto: string; observaciones: string }): Correo {
  return {
    asunto: `Tu proyecto "${d.proyecto}" necesita correcciones`,
    titulo: "Tu proyecto necesita correcciones",
    parrafos: [`El equipo de Club + revisó "${d.proyecto}" y lo devolvió para corregir. Cuando esté, volvé a enviarlo.`],
    destacado: d.observaciones ? { rotulo: "Observaciones", texto: d.observaciones } : undefined,
    boton: { texto: "Corregir el proyecto", url: panel("/proyecto") },
  };
}

export function estadoProyecto(d: { proyecto: string; estado: "pausado" | "publicado" | "cancelado"; motivo: string }): Correo {
  const t = {
    pausado: ["quedó en pausa", "Tu proyecto quedó en pausa", "Mientras esté en pausa no recibe aportes."],
    publicado: ["volvió a estar activo", "Tu proyecto volvió a estar activo", "Ya recibe aportes de nuevo."],
    cancelado: ["fue cancelado", "Tu proyecto fue cancelado", "Ya no recibe aportes. Lo recaudado hasta hoy se rinde igual, desde Rendir en el panel."],
  }[d.estado];
  return {
    asunto: `Tu proyecto "${d.proyecto}" ${t[0]}`,
    titulo: t[1],
    parrafos: [`El equipo de Club + cambió el estado de "${d.proyecto}". ${t[2]}`],
    destacado: d.motivo && d.estado !== "publicado" ? { rotulo: "Motivo", texto: d.motivo } : undefined,
    boton: { texto: "Ir al panel", url: panel() },
  };
}

export function plazoExtendido(d: { proyecto: string; dias: number; fecha: string }): Correo {
  return {
    asunto: `Más plazo para "${d.proyecto}": hasta el ${fechaLarga(d.fecha)}`,
    titulo: "La etapa tiene más plazo",
    parrafos: [
      `El equipo de Club + extendió ${dias(d.dias)} el plazo de la etapa en curso de "${d.proyecto}". Ahora cierra el ${fechaLarga(d.fecha)}.`,
      "El plazo se extiende una sola vez por etapa. Es buen momento para volver a compartir el proyecto.",
    ],
    boton: { texto: "Compartir el proyecto", url: panel("/compartir") },
  };
}

export function transferenciaNueva(d: { aportante: string; monto: number; proyecto: string }): Correo {
  return {
    asunto: `Transferencia nueva por confirmar: ${pesos(d.monto)}`,
    titulo: "Hay una transferencia por confirmar",
    parrafos: [
      `${d.aportante} avisó que transfirió ${pesos(d.monto)} para "${d.proyecto}" y subió el comprobante.`,
      "Fijate si entró a la cuenta y confirmala o rechazala. Hasta entonces no suma a la barra.",
    ],
    boton: { texto: "Revisar en Aportes", url: panel("/aportes") },
  };
}

export function transferenciasDemoradas(d: { n: number; total: number }): Correo {
  const una = d.n === 1;
  return {
    asunto: una ? "Hay una transferencia esperando que la confirmes" : `Hay ${d.n} transferencias esperando que las confirmes`,
    titulo: una ? "Una transferencia espera tu confirmación" : `${d.n} transferencias esperan tu confirmación`,
    parrafos: [
      `${una ? "Una persona transfirió" : `${d.n} personas transfirieron`} ${pesos(d.total)} en total hace más de dos días y todavía ${una ? "espera" : "esperan"} la confirmación.`,
      "Hasta que no confirmes, ese aporte no suma a la barra y la persona no recibe su constancia.",
    ],
    boton: { texto: "Revisar en Aportes", url: panel("/aportes") },
  };
}

export function etapaPorVencer(d: { proyecto: string; numero: number; dias: number; falta: number; slug: string }): Correo {
  const queda = d.dias === 0 ? "Hoy vence" : d.dias === 1 ? "Queda 1 día" : `Quedan ${d.dias} días`;
  return {
    asunto: `${queda}: faltan ${pesos(d.falta)} en "${d.proyecto}"`,
    titulo: `${queda} y faltan ${pesos(d.falta)}`,
    parrafos: [
      `La etapa ${d.numero} de "${d.proyecto}" ${d.dias === 0 ? "vence hoy" : `vence en ${dias(d.dias)}`} y faltan ${pesos(d.falta)} para la meta.`,
      "Es el mejor momento para volver a compartir el proyecto.",
    ],
    boton: { texto: "Compartir el proyecto", url: panel("/compartir") },
    cierre: `Página del proyecto: ${proyecto(d.slug)}`,
  };
}

export function etapaVencida(d: { proyecto: string; numero: number; recaudado: number }): Correo {
  return {
    asunto: `Venció el plazo de la etapa ${d.numero} de "${d.proyecto}"`,
    titulo: "Venció el plazo de la etapa",
    parrafos: [
      `La etapa ${d.numero} de "${d.proyecto}" cerró con ${pesos(d.recaudado)}.`,
      `Ahora toca comprar lo que alcance con lo recaudado y rendirlo, con el resumen de la compra y fotos. Hay ${DIAS_PARA_RENDIR} días para rendir.`,
    ],
    boton: { texto: "Ir a Rendir", url: panel("/rendir") },
  };
}

export function etapaCompletaEntidad(d: { proyecto: string; numero: number }): Correo {
  return {
    asunto: `Etapa completa: "${d.proyecto}" llegó a la meta`,
    titulo: "Llegaron a la meta",
    parrafos: [
      `La etapa ${d.numero} de "${d.proyecto}" llegó a la meta.`,
      `Ahora toca comprar y rendir, con el resumen de la compra, la factura y las fotos. Hay ${DIAS_PARA_RENDIR} días. Sin rendición aprobada no se abre la etapa siguiente.`,
    ],
    boton: { texto: "Ir a Rendir", url: panel("/rendir") },
  };
}

export function faltaRendir(d: { proyecto: string; numero: number; dias: number }): Correo {
  return {
    asunto: `Falta rendir la etapa ${d.numero} de "${d.proyecto}"`,
    titulo: d.dias === 0 ? "Hoy vence el plazo para rendir" : `Quedan ${dias(d.dias)} para rendir`,
    parrafos: [
      `${d.dias === 0 ? "Hoy vence el plazo" : `Quedan ${dias(d.dias)}`} para rendir la etapa ${d.numero} de "${d.proyecto}".`,
      "Si el plazo pasa sin rendición, la página del proyecto lo va a mostrar.",
    ],
    boton: { texto: "Cargar la rendición", url: panel("/rendir") },
  };
}

export function rendicionVencida(d: { proyecto: string; numero: number }): Correo {
  return {
    asunto: `Venció el plazo para rendir la etapa ${d.numero} de "${d.proyecto}"`,
    titulo: "Venció el plazo para rendir",
    parrafos: [
      `Pasaron los ${DIAS_PARA_RENDIR} días para rendir la etapa ${d.numero} de "${d.proyecto}".`,
      "La página del proyecto ya muestra que la rendición está atrasada. Cargala cuanto antes.",
    ],
    boton: { texto: "Cargar la rendición", url: panel("/rendir") },
  };
}

export function rendicionDevuelta(d: { proyecto: string; numero: number; observaciones: string }): Correo {
  return {
    asunto: `La rendición de la etapa ${d.numero} necesita correcciones`,
    titulo: "La rendición necesita correcciones",
    parrafos: [
      `El equipo de Club + revisó la rendición de la etapa ${d.numero} de "${d.proyecto}" y pidió correcciones. Cuando esté, volvé a enviarla.`,
    ],
    destacado: d.observaciones ? { rotulo: "Observaciones", texto: d.observaciones } : undefined,
    boton: { texto: "Corregir la rendición", url: panel("/rendir") },
  };
}

export function rendicionAprobada(d: { proyecto: string; numero: number }): Correo {
  return {
    asunto: `Rendición aprobada: etapa ${d.numero} de "${d.proyecto}"`,
    titulo: "Rendición aprobada",
    parrafos: [
      `Club + aprobó la rendición de la etapa ${d.numero} de "${d.proyecto}".`,
      "Ya está publicada y les avisamos a quienes aportaron para que vean las fotos.",
    ],
    boton: { texto: "Ir al panel", url: panel() },
  };
}

export function beneficioResuelto(d: { titulo: string; aprobado: boolean }): Correo {
  return d.aprobado
    ? {
        asunto: `Tu beneficio "${d.titulo}" ya está publicado`,
        titulo: "Tu beneficio ya está publicado",
        parrafos: [`Club + aprobó "${d.titulo}". Ya lo ven las personas de Club + Socios.`],
        boton: { texto: "Ver mis beneficios", url: panel("/beneficios") },
      }
    : {
        asunto: `Tu beneficio "${d.titulo}" no se publicó`,
        titulo: "Tu beneficio no se publicó",
        parrafos: [`Club + revisó "${d.titulo}" y no lo publicó. Podés cargarlo de nuevo con los cambios, o respondernos este correo.`],
        boton: { texto: "Ver mis beneficios", url: panel("/beneficios") },
      };
}

export function aliasResuelto(d: { aprobado: boolean; alias: string; respuesta: string }): Correo {
  return d.aprobado
    ? {
        asunto: "Cambiamos la cuenta para transferencias",
        titulo: "La cuenta para transferencias ya cambió",
        parrafos: [
          `Club + aprobó el cambio. Desde ahora, quien elija transferir ve este alias: ${d.alias}.`,
          "Si nadie de la entidad pidió este cambio, respondé este correo ahora mismo.",
        ],
        destacado: d.respuesta ? { rotulo: "Nota de Club +", texto: d.respuesta } : undefined,
        boton: { texto: "Ver mi perfil", url: panel("/club") },
        siempre: true,
      }
    : {
        asunto: "No cambiamos la cuenta para transferencias",
        titulo: "El cambio de cuenta no se aprobó",
        parrafos: [
          `Club + revisó el pedido de cambiar el alias a ${d.alias} y no lo aprobó. La gente sigue viendo la cuenta de siempre.`,
          "Podés volver a pedirlo desde tu perfil, o respondernos este correo.",
        ],
        destacado: d.respuesta ? { rotulo: "Motivo", texto: d.respuesta } : undefined,
        boton: { texto: "Ver mi perfil", url: panel("/club") },
        siempre: true,
      };
}

// ───────────────────────── Para empresas y consultas ─────────────────────────

export function propuestaRecibida(d: { contacto: string; empresa: string; tipo: string; monto: number; proyecto: string; entidad: string; slug: string }): Correo {
  return {
    asunto: `Recibimos la propuesta de ${d.empresa}`,
    titulo: "Recibimos tu propuesta",
    saludo: `Hola ${d.contacto}:`,
    parrafos: [
      `Gracias por querer acompañar "${d.proyecto}" de ${d.entidad}. Ya tenemos la propuesta de ${d.empresa}.`,
      "Una persona del equipo de Club + te va a escribir para coordinar los detalles. Hasta que no lo acordemos con vos, no se publica nada con el nombre de la empresa.",
    ],
    datos: [
      ["Cómo se suma", d.tipo],
      ["Monto", pesos(d.monto)],
    ],
    boton: { texto: "Ver el proyecto", url: proyecto(d.slug) },
    siempre: true,
  };
}

export function consultaRecibida(d: { contacto: string; entidad: string }): Correo {
  return {
    asunto: "Recibimos tu consulta por Club + Servicios",
    titulo: "Recibimos tu consulta",
    saludo: `Hola ${d.contacto}:`,
    parrafos: [
      `Ya tenemos la consulta de ${d.entidad} por Club + Servicios.`,
      "Una persona del equipo te va a escribir para conversar qué necesita la entidad. Consultar no tiene costo y no te compromete a nada.",
    ],
    boton: { texto: "Ver Club + Servicios", url: `${urlBase()}/servicios` },
    siempre: true,
  };
}

// ───────────────────────── Para el equipo de Club + ─────────────────────────

export function invitacionEquipo(d: { nombre: string; quien: string; enlace: string }): Correo {
  return {
    asunto: "Te sumaron al equipo de Club +",
    titulo: "Te sumaron al equipo",
    saludo: `Hola ${d.nombre}:`,
    parrafos: [`${d.quien} te sumó al equipo de Club +. Para entrar al panel primero elegí tu clave. El enlace vale 7 días.`],
    boton: { texto: "Elegir mi clave", url: d.enlace },
  };
}

export function equipoProyectoNuevo(d: { entidad: string; proyecto: string; etapas: number }): Correo {
  return {
    asunto: `Proyecto nuevo para revisar: ${d.proyecto}`,
    titulo: "Proyecto nuevo para revisar",
    parrafos: [`${d.entidad} cargó el proyecto "${d.proyecto}" con ${d.etapas} etapa${d.etapas === 1 ? "" : "s"}. Espera tu revisión para publicarse.`],
    boton: { texto: "Abrir el Tablero", url: admin() },
  };
}

export function equipoRendicion(d: { proveedor: string; monto: number }): Correo {
  return {
    asunto: `Rendición para revisar: ${d.proveedor}, ${pesos(d.monto)}`,
    titulo: "Rendición para revisar",
    parrafos: [`Una entidad envió la rendición de una etapa: gastó ${pesos(d.monto)} en ${d.proveedor}. Espera tu revisión.`],
    boton: { texto: "Abrir el Tablero", url: admin() },
  };
}

export function equipoRendicionAtrasada(d: { entidad: string; proyecto: string; numero: number }): Correo {
  return {
    asunto: `Rendición atrasada: ${d.entidad}, etapa ${d.numero}`,
    titulo: "Rendición atrasada",
    parrafos: [
      `${d.entidad} no rindió la etapa ${d.numero} de "${d.proyecto}" dentro de los ${DIAS_PARA_RENDIR} días.`,
      "La página del proyecto ya lo muestra. Conviene llamarlos.",
    ],
    boton: { texto: "Ver los proyectos", url: admin("/proyectos") },
  };
}

export function equipoBeneficio(d: { entidad: string; titulo: string }): Correo {
  return {
    asunto: `Beneficio para aprobar: ${d.titulo}`,
    titulo: "Beneficio para aprobar",
    parrafos: [`${d.entidad} cargó un beneficio para Club + Socios: "${d.titulo}". No se publica hasta que lo apruebes.`],
    boton: { texto: "Revisar en Socios", url: admin("/socios") },
  };
}

export function equipoPropuesta(d: { empresa: string; tipo: string; monto: number; contacto: string; email: string }): Correo {
  return {
    asunto: `Propuesta nueva de una empresa: ${d.empresa}`,
    titulo: "Propuesta nueva de una empresa",
    parrafos: [`${d.empresa} mandó una propuesta.`],
    datos: [
      ["Cómo se suma", d.tipo],
      ["Monto", pesos(d.monto)],
      ["Contacto", d.contacto],
      ["Correo", d.email],
    ],
    boton: { texto: "Ver en Empresas", url: admin("/empresas") },
  };
}

export function equipoCambioAlias(d: { entidad: string; actual: string; nuevo: string; clubId: number }): Correo {
  return {
    asunto: `Cambio de alias para aprobar: ${d.entidad}`,
    titulo: "Cambio de alias para aprobar",
    parrafos: [
      `${d.entidad} pidió cambiar la cuenta donde recibe las transferencias. Hasta que lo apruebes, la gente sigue viendo el alias actual.`,
      "Antes de aprobar conviene llamar a alguien de la entidad que conozcas y confirmar que el pedido es de ellos.",
    ],
    datos: [
      ["Alias actual", d.actual || "Sin cargar"],
      ["Alias pedido", d.nuevo],
    ],
    boton: { texto: "Revisar el pedido", url: admin(`/clubes/${d.clubId}`) },
  };
}

export function equipoConsulta(d: { contacto: string; entidad: string; ciudad: string }): Correo {
  return {
    asunto: `Club + Servicios: consulta de ${d.entidad}`,
    titulo: "Consulta nueva de Club + Servicios",
    parrafos: [`${d.contacto} pidió que lo contacten por Club + Servicios (${d.entidad}${d.ciudad ? `, ${d.ciudad}` : ""}).`],
    boton: { texto: "Ver en Servicios", url: admin("/servicios") },
  };
}

// ───────────────────────── Catálogo para la vista previa ─────────────────────────

export interface Muestra {
  clave: string;
  nombre: string;
  /** Cuándo sale este correo. */
  cuando: string;
  correo: Correo;
}

/** Todas las plantillas con datos de ejemplo, agrupadas por a quién le llegan. */
export function catalogo(): { grupo: string; muestras: Muestra[] }[] {
  const e = "Club Atlético Gorriti";
  const pr = "Luces para la cancha";
  const slug = "luces-gorriti";
  const enlace = `${urlBase()}/activar`;
  return [
    {
      grupo: "Para quienes aportan",
      muestras: [
        {
          clave: "constancia",
          nombre: "Constancia del aporte",
          cuando: "Cuando el aporte queda confirmado: al pagar con Mercado Pago, o cuando la entidad confirma la transferencia o carga el efectivo.",
          correo: constancia({ nombre: "Lucía", apellido: "Mamaní", dni: "30.111.222", monto: 5000, medio: "Transferencia", codigo: "a1b2c3d4", proyecto: pr, slug, entidad: e, socio: true }),
        },
        {
          clave: "comprobante",
          nombre: "Comprobante recibido",
          cuando: "Cuando la persona sube el comprobante de su transferencia. Nuevo.",
          correo: comprobanteRecibido({ nombre: "Lucía", monto: 5000, proyecto: pr, entidad: e, slug }),
        },
        {
          clave: "rechazada",
          nombre: "Transferencia no confirmada",
          cuando: "Cuando la entidad o Club + rechaza una transferencia.",
          correo: transferenciaRechazada({ nombre: "Lucía", monto: 5000, proyecto: pr, entidad: e, motivo: "El club no encontró la transferencia en su cuenta.", slug }),
        },
        {
          clave: "anulado",
          nombre: "Aporte anulado",
          cuando: "Cuando Club + anula un aporte ya confirmado. Nuevo.",
          correo: aporteAnulado({ nombre: "Lucía", monto: 5000, proyecto: pr, entidad: e, motivo: "El pago se hizo dos veces por error." }),
        },
        {
          clave: "meta",
          nombre: "Etapa completa",
          cuando: "Cuando la etapa llega a la meta. Les llega a todas las personas que aportaron a esa etapa.",
          correo: etapaCompletaAportante({ entidad: e, proyecto: pr, numero: 1, slug }),
        },
        {
          clave: "rendicion",
          nombre: "Rendición publicada",
          cuando: "Cuando Club + aprueba la rendición de la etapa.",
          correo: rendicionPublicada({ entidad: e, proyecto: pr, numero: 1, slug }),
        },
        {
          clave: "plazo",
          nombre: "Terminó el plazo sin llegar a la meta",
          cuando: "Al día siguiente de vencer una etapa que no llegó a la meta.",
          correo: plazoTerminado({ entidad: e, proyecto: pr, numero: 1, recaudado: 412000, slug }),
        },
        {
          clave: "cancelado-aportante",
          nombre: "Proyecto cancelado",
          cuando: "Cuando Club + cancela un proyecto que ya tenía aportes. Nuevo.",
          correo: proyectoCanceladoAportante({ entidad: e, proyecto: pr, motivo: "El club decidió encarar la obra con otro presupuesto.", slug }),
        },
        {
          clave: "competencia",
          nombre: "Cambio de competencia (deportistas)",
          cuando: "Cuando el torneo no se hace o el deportista no viaja, y la plata pasa a su próxima competencia.",
          correo: cambioCompetencia({
            entidad: "Abril Choque",
            proyecto: "Viaje al Argentino de Ruta",
            anterior: "el Campeonato Argentino de Ruta",
            competencia: "Vuelta de Salta",
            lugar: "Salta",
            nota: "El campeonato se suspendió por el clima.",
            slug: "viaje-argentino-ruta",
          }),
        },
        {
          clave: "socio",
          nombre: "Entrada a Club + Socios",
          cuando: "Cuando una persona pide entrar a su credencial desde la página de Socios.",
          correo: accesoSocio({ enlace: `${urlBase()}/socios/entrar` }),
        },
      ],
    },
    {
      grupo: "Para clubes y deportistas",
      muestras: [
        {
          clave: "invitacion",
          nombre: "Invitación al panel",
          cuando: "Cuando sumás un usuario a una entidad.",
          correo: invitacionEntidad({ nombre: "Carlos", entidad: e, enlace }),
        },
        {
          clave: "reinvitacion",
          nombre: "Invitación reenviada",
          cuando: "Cuando reenviás una invitación que la persona no usó.",
          correo: invitacionReenviada({ nombre: "Carlos", enlace }),
        },
        {
          clave: "clave",
          nombre: "Clave nueva",
          cuando: "Cuando alguien usa Olvidé mi clave.",
          correo: claveNueva({ nombre: "Carlos", enlace: `${urlBase()}/recuperar` }),
        },
        {
          clave: "publicado",
          nombre: "Proyecto publicado",
          cuando: "Cuando aprobás y publicás un proyecto.",
          correo: proyectoPublicado({ proyecto: pr, slug }),
        },
        {
          clave: "devuelto",
          nombre: "Proyecto devuelto con observaciones",
          cuando: "Cuando devolvés un proyecto para corregir.",
          correo: proyectoDevuelto({ proyecto: pr, observaciones: "Falta el presupuesto de la segunda etapa y una foto de la cancha." }),
        },
        {
          clave: "pausado",
          nombre: "Proyecto en pausa, reactivado o cancelado",
          cuando: "Cuando cambiás el estado de un proyecto. El texto cambia según el caso; este es el de pausa.",
          correo: estadoProyecto({ proyecto: pr, estado: "pausado", motivo: "Falta actualizar el alias de la cuenta." }),
        },
        {
          clave: "extendido",
          nombre: "Plazo extendido",
          cuando: "Cuando extendés el plazo de una etapa. Nuevo.",
          correo: plazoExtendido({ proyecto: pr, dias: 15, fecha: "2027-01-30" }),
        },
        {
          clave: "transferencia",
          nombre: "Transferencia por confirmar",
          cuando: "Cuando una persona sube el comprobante de una transferencia.",
          correo: transferenciaNueva({ aportante: "Lucía Mamaní", monto: 5000, proyecto: pr }),
        },
        {
          clave: "demoradas",
          nombre: "Transferencias sin confirmar hace dos días",
          cuando: "Solo, una vez por transferencia, a las 48 horas sin respuesta.",
          correo: transferenciasDemoradas({ n: 3, total: 17000 }),
        },
        {
          clave: "por-vencer",
          nombre: "Etapa por vencer",
          cuando: "Solo, cuando faltan 5 días o menos y no se llegó a la meta.",
          correo: etapaPorVencer({ proyecto: pr, numero: 1, dias: 5, falta: 88000, slug }),
        },
        {
          clave: "vencida",
          nombre: "Venció el plazo de la etapa",
          cuando: "Solo, al día siguiente de vencer una etapa que no llegó a la meta.",
          correo: etapaVencida({ proyecto: pr, numero: 1, recaudado: 412000 }),
        },
        {
          clave: "meta-entidad",
          nombre: "Etapa completa",
          cuando: "Cuando la etapa llega a la meta.",
          correo: etapaCompletaEntidad({ proyecto: pr, numero: 1 }),
        },
        {
          clave: "falta-rendir",
          nombre: "Falta rendir",
          cuando: "Solo, cuando quedan 10 días o menos para rendir.",
          correo: faltaRendir({ proyecto: pr, numero: 1, dias: 10 }),
        },
        {
          clave: "rendicion-vencida",
          nombre: "Venció el plazo para rendir",
          cuando: "Solo, cuando pasan los 30 días sin rendición.",
          correo: rendicionVencida({ proyecto: pr, numero: 1 }),
        },
        {
          clave: "rendicion-devuelta",
          nombre: "Rendición con correcciones",
          cuando: "Cuando pedís correcciones en una rendición.",
          correo: rendicionDevuelta({ proyecto: pr, numero: 1, observaciones: "La factura no se lee. Subila de nuevo, por favor." }),
        },
        {
          clave: "rendicion-aprobada",
          nombre: "Rendición aprobada",
          cuando: "Cuando aprobás una rendición.",
          correo: rendicionAprobada({ proyecto: pr, numero: 1 }),
        },
        {
          clave: "alias",
          nombre: "Cambio de cuenta aprobado o rechazado",
          cuando: "Cuando resolvés un pedido de cambio de alias. Este es el de aprobado. Nuevo.",
          correo: aliasResuelto({ aprobado: true, alias: "gorriti.club.mp", respuesta: "" }),
        },
        {
          clave: "beneficio",
          nombre: "Beneficio aprobado o rechazado",
          cuando: "Cuando resolvés un beneficio que cargó la entidad. Este es el de aprobado.",
          correo: beneficioResuelto({ titulo: "2x1 en la cantina los días de partido", aprobado: true }),
        },
      ],
    },
    {
      grupo: "Para empresas y consultas",
      muestras: [
        {
          clave: "propuesta",
          nombre: "Propuesta recibida",
          cuando: "Cuando una empresa manda una propuesta desde la página de un proyecto. Nuevo.",
          correo: propuestaRecibida({ contacto: "Marta", empresa: "Ferretería El Tornillo", tipo: "Igualar los aportes", monto: 200000, proyecto: pr, entidad: e, slug }),
        },
        {
          clave: "consulta",
          nombre: "Consulta de Club + Servicios recibida",
          cuando: "Cuando una entidad manda una consulta desde la página de Servicios. Nuevo.",
          correo: consultaRecibida({ contacto: "Carlos", entidad: e }),
        },
      ],
    },
    {
      grupo: "Para el equipo de Club +",
      muestras: [
        {
          clave: "equipo-invitacion",
          nombre: "Invitación al equipo",
          cuando: "Cuando sumás a una persona al equipo.",
          correo: invitacionEquipo({ nombre: "Sofía", quien: "Mauricio", enlace }),
        },
        {
          clave: "equipo-proyecto",
          nombre: "Proyecto para revisar",
          cuando: "Cuando una entidad envía un proyecto a revisión.",
          correo: equipoProyectoNuevo({ entidad: e, proyecto: pr, etapas: 2 }),
        },
        {
          clave: "equipo-rendicion",
          nombre: "Rendición para revisar",
          cuando: "Cuando una entidad envía una rendición.",
          correo: equipoRendicion({ proveedor: "Electricidad Norte", monto: 398000 }),
        },
        {
          clave: "equipo-atrasada",
          nombre: "Rendición atrasada",
          cuando: "Solo, cuando una entidad no rinde dentro del plazo.",
          correo: equipoRendicionAtrasada({ entidad: e, proyecto: pr, numero: 1 }),
        },
        {
          clave: "equipo-beneficio",
          nombre: "Beneficio para aprobar",
          cuando: "Cuando una entidad carga un beneficio de Club + Socios.",
          correo: equipoBeneficio({ entidad: e, titulo: "2x1 en la cantina los días de partido" }),
        },
        {
          clave: "equipo-propuesta",
          nombre: "Propuesta de una empresa",
          cuando: "Cuando una empresa manda una propuesta.",
          correo: equipoPropuesta({ empresa: "Ferretería El Tornillo", tipo: "Igualar los aportes", monto: 200000, contacto: "Marta Quispe", email: "marta@ejemplo.com" }),
        },
        {
          clave: "equipo-alias",
          nombre: "Cambio de alias para aprobar",
          cuando: "Cuando una entidad pide cambiar la cuenta donde recibe las transferencias. Nuevo.",
          correo: equipoCambioAlias({ entidad: e, actual: "gorriti.club", nuevo: "gorriti.club.mp", clubId: 1 }),
        },
        {
          clave: "equipo-consulta",
          nombre: "Consulta de Club + Servicios",
          cuando: "Cuando llega una consulta desde la página de Servicios.",
          correo: equipoConsulta({ contacto: "Carlos", entidad: e, ciudad: "San Salvador de Jujuy" }),
        },
      ],
    },
  ];
}
