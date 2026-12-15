import "server-only";
import { sql, sqlUno } from "./db";
import { avisarEquipo } from "./avisos";
import { enviarCorreo } from "./correo";
import { consultaRecibida, equipoConsulta } from "./plantillas";

/** Qué puede necesitar una entidad. La clave se guarda; el texto es lo que se lee. */
export const NECESIDADES: Record<string, string> = {
  personeria: "Personería jurídica (tenerla o ponerla al día)",
  autoridades: "Autoridades y actas al día",
  balances: "Balances y libros",
  impuestos: "CUIT e inscripciones",
  cuenta: "Cuenta bancaria a nombre de la entidad",
  finanzas: "Ordenar ingresos y gastos",
  nose: "No sé por dónde empezar",
};

export const ESTADOS_CONSULTA: Record<string, string> = {
  nueva: "Nueva",
  contactada: "Contactada",
  en_curso: "En curso",
  cerrada: "Terminada",
  descartada: "Descartada",
};

export const TIPOS_CONSULTA: Record<string, string> = { club: "Club o asociación", deportista: "Deportista", otra: "Otra entidad" };

export interface Consulta {
  id: number;
  entidad: string;
  tipo: string;
  ciudad: string;
  contacto: string;
  email: string;
  telefono: string;
  necesita: string;
  mensaje: string;
  estado: string;
  nota: string;
  creado_el: Date;
}

/** Freno contra abuso: por correo y en total, en un día. */
export async function demasiadasConsultas(email: string) {
  const f = await sqlUno<{ suyas: number; todas: number }>(
    `select (count(*) filter (where lower(email) = $1))::int as suyas, count(*)::int as todas
     from consultas_servicio where creado_el > now() - interval '1 day'`,
    [email.toLowerCase()],
  );
  return (f?.suyas ?? 0) >= 2 || (f?.todas ?? 0) >= 40;
}

export async function crearConsulta(d: Omit<Consulta, "id" | "estado" | "nota" | "creado_el">) {
  await sql(
    `insert into consultas_servicio (entidad, tipo, ciudad, contacto, email, telefono, necesita, mensaje)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [d.entidad, d.tipo, d.ciudad, d.contacto, d.email, d.telefono, d.necesita, d.mensaje],
  );
  await avisarEquipo(equipoConsulta({ contacto: d.contacto, entidad: d.entidad, ciudad: d.ciudad }));
  await enviarCorreo(d.email, consultaRecibida({ contacto: d.contacto, entidad: d.entidad }));
}

export async function consultas() {
  return sql<Consulta>("select * from consultas_servicio order by (estado = 'nueva') desc, creado_el desc limit 200");
}

export async function consultasNuevas() {
  return (await sqlUno<{ n: number }>("select count(*)::int as n from consultas_servicio where estado = 'nueva'"))?.n ?? 0;
}

export async function actualizarConsulta(id: number, estado: string, nota: string) {
  if (!(estado in ESTADOS_CONSULTA)) return;
  await sql("update consultas_servicio set estado = $2, nota = $3 where id = $1", [id, estado, nota]);
}
