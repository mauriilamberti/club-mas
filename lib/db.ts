import "server-only";
import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { hashClave } from "./claves";
import { CLAVE_DEMO, MODO_DEMO } from "./config";

/**
 * Acceso a la base de datos.
 *
 * - Con DATABASE_URL (la cadena de conexión de Supabase) usa ese Postgres.
 * - Sin DATABASE_URL usa PGlite: un Postgres embebido que guarda en .data/
 *   y no necesita instalar ni configurar nada. Es lo que hace andar la demo.
 *
 * En los dos casos corre el mismo SQL: supabase/migrations y supabase/seed.sql.
 */

export type Fila = Record<string, unknown>;

interface Motor {
  consultar(sql: string, parametros?: unknown[]): Promise<Fila[]>;
  ejecutar(sql: string): Promise<void>;
}

const TABLAS = [
  "intentos",
  "cambios_alias",
  "consultas_servicio",
  "imagenes_proyecto",
  "movimientos_comision",
  "historial",
  "beneficios",
  "socios",
  "propuestas_empresa",
  "bajas_correo",
  "correos",
  "rendiciones",
  "aportes",
  "archivos",
  "etapas",
  "proyectos",
  "miembros",
  "notas_club",
  "fotos_club",
  "clubes",
  "ligas",
];

// Migraciones posteriores al esquema inicial, con la consulta que dice si todavía falta aplicarla.
// El tercer dato, si está, es el bloque de seed.sql con los ejemplos de esa migración: en una base que ya
// tenía los datos de ejemplo se corre también, para que la demo publicada los muestre sin reiniciarla.
const MIGRACIONES: [string, string, string?][] = [
  ["0002_panel_club_mas.sql", "to_regclass('public.propuestas_empresa') is null"],
  [
    "0003_empresas_en_proyecto.sql",
    "not exists (select 1 from information_schema.columns where table_name = 'propuestas_empresa' and column_name = 'acordada_el')",
  ],
  ["0004_socios.sql", "to_regclass('public.beneficios') is null"],
  ["0005_control.sql", "to_regclass('public.historial') is null"],
  ["0006_avisos_comisiones.sql", "to_regclass('public.movimientos_comision') is null"],
  [
    "0007_deportistas.sql",
    "not exists (select 1 from information_schema.columns where table_name = 'clubes' and column_name = 'tipo')",
  ],
  [
    "0008_empresas_pago.sql",
    "not exists (select 1 from information_schema.columns where table_name = 'propuestas_empresa' and column_name = 'pagada_el')",
  ],
  ["0009_detalle_perfil.sql", "to_regclass('public.imagenes_proyecto') is null", "ejemplos-0009"],
  ["0010_servicios.sql", "to_regclass('public.consultas_servicio') is null"],
  [
    "0011_correos_html.sql",
    "not exists (select 1 from information_schema.columns where table_name = 'correos' and column_name = 'html')",
  ],
  [
    "0012_deportista_ejemplo.sql",
    // Solo en la demo: la base tiene los usuarios de ejemplo pero le falta la deportista.
    "exists (select 1 from miembros where email = 'gorriti@clubmas.demo') and not exists (select 1 from miembros where email = 'deportista@clubmas.demo')",
    "ejemplos-deportista",
  ],
  ["0013_alias_cotizacion_acuerdo.sql", "to_regclass('public.cambios_alias') is null"],
  ["0014_intentos.sql", "to_regclass('public.intentos') is null"],
  [
    "0015_mercadopago_split.sql",
    "not exists (select 1 from information_schema.columns where table_name = 'aportes' and column_name = 'comision_cobrada')",
  ],
];

function bloqueDeEjemplos(nombre: string) {
  const seed = leerSql("seed.sql");
  const desde = seed.indexOf(`-- >>> ${nombre}`);
  const hasta = seed.indexOf(`-- <<< ${nombre}`);
  return desde >= 0 && hasta > desde ? seed.slice(desde, hasta) : "";
}

const PLAZO_CONSULTA_MS = 8_000;
const PLAZO_MIGRACION_MS = 60_000;

class ErrorDeConexion extends Error {}

const CORTES = ["CONNECTION_CLOSED", "CONNECTION_ENDED", "CONNECTION_DESTROYED", "CONNECT_TIMEOUT", "ECONNRESET", "ETIMEDOUT", "EPIPE"];

function esCorteDeConexion(error: unknown) {
  if (error instanceof ErrorDeConexion) return true;
  const codigo = (error as { code?: unknown } | null)?.code;
  return typeof codigo === "string" && CORTES.includes(codigo);
}

function esLectura(texto: string) {
  return /^\s*select\b/i.test(texto) && !/\b(insert|update|delete)\b/i.test(texto);
}

function leerSql(...partes: string[]) {
  return readFileSync(join(process.cwd(), "supabase", ...partes), "utf8");
}

async function crearMotor(): Promise<Motor> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    // prepare:false es necesario con el pooler de Supabase en modo transacción.
    // En Vercel las funciones se congelan entre visitas y una conexión puede quedar muerta sin avisar:
    // se sueltan las conexiones ociosas, y ninguna consulta espera para siempre.
    const opciones = {
      prepare: false,
      // Una sola conexión por función; las consultas hacen fila (ver deAUna más abajo).
      max: 1,
      idle_timeout: 20,
      max_lifetime: 60 * 5,
      connect_timeout: 10,
      onnotice: () => {},
    };
    let cliente = postgres(url, opciones);
    const correr = async (texto: string, parametros: unknown[], plazoMs: number, reintentar: boolean): Promise<Fila[]> => {
      const usado = cliente;
      let reloj: ReturnType<typeof setTimeout> | undefined;
      try {
        return (await Promise.race([
          usado.unsafe(texto, parametros as never[]),
          new Promise<never>((_, rechazar) => {
            reloj = setTimeout(() => rechazar(new ErrorDeConexion("La base de datos tardó demasiado en responder.")), plazoMs);
          }),
        ])) as unknown as Fila[];
      } catch (error) {
        if (!esCorteDeConexion(error)) throw error;
        // La conexión no sirve más: se descarta y la próxima consulta abre una nueva.
        if (usado === cliente) {
          cliente = postgres(url, opciones);
          usado.end({ timeout: 0 }).catch(() => {});
        }
        // Solo las lecturas se repiten solas; una escritura repetida podría duplicarse.
        if (reintentar && esLectura(texto)) return correr(texto, parametros, plazoMs, false);
        throw error;
      } finally {
        clearTimeout(reloj);
      }
    };
    // Las consultas van de a una. Si una página pide varias a la vez, el cliente las mandaba juntas
    // por la misma conexión sin esperar respuesta, y el pooler de Supabase no las contestaba nunca.
    // El plazo de cada consulta corre recién cuando le toca.
    let fila: Promise<unknown> = Promise.resolve();
    const deAUna = <T,>(tarea: () => Promise<T>): Promise<T> => {
      const turno = fila.then(tarea, tarea);
      fila = turno.catch(() => {});
      return turno;
    };
    return {
      consultar: (texto, parametros = []) => deAUna(() => correr(texto, parametros, PLAZO_CONSULTA_MS, true)),
      ejecutar: async (texto) => {
        await deAUna(() => correr(texto, [], PLAZO_MIGRACION_MS, false));
      },
    };
  }

  const { PGlite } = await import("@electric-sql/pglite");
  let carpeta = process.env.PGLITE_DIR;
  // En Vercel el disco es de solo lectura: la base vive en memoria y se reinicia sola.
  if (!carpeta && !process.env.VERCEL) carpeta = join(process.cwd(), ".data", "pglite");
  if (carpeta && carpeta !== "memoria") mkdirSync(carpeta, { recursive: true });
  const pg = new PGlite(carpeta && carpeta !== "memoria" ? carpeta : undefined);
  await pg.waitReady;
  return {
    consultar: async (texto, parametros = []) =>
      (await pg.query(texto, parametros)).rows as Fila[],
    ejecutar: async (texto) => {
      await pg.exec(texto);
    },
  };
}

async function crearTablas(motor: Motor) {
  await motor.ejecutar(leerSql("migrations", "0001_esquema.sql"));
  for (const [archivo] of MIGRACIONES) await motor.ejecutar(leerSql("migrations", archivo));
}

async function sembrar(motor: Motor) {
  await crearTablas(motor);
  await motor.ejecutar(leerSql("seed.sql"));
  await motor.consultar("update miembros set clave_hash = $1 where clave_hash is null", [
    hashClave(CLAVE_DEMO),
  ]);
}

async function iniciar(): Promise<Motor> {
  const motor = await crearMotor();
  const existe = await motor.consultar("select to_regclass('public.clubes') as tabla");
  if (!existe[0]?.tabla) await sembrar(motor);
  // Bases creadas antes de una migración: se les aplica lo que falte.
  for (const [archivo, falta, ejemplos] of MIGRACIONES) {
    const fila = await motor.consultar(`select (${falta}) as falta`);
    if (!fila[0]?.falta) continue;
    await motor.ejecutar(leerSql("migrations", archivo));
    // Los ejemplos solo se cargan en la demo: una base real nunca recibe datos inventados.
    const bloque = ejemplos && MODO_DEMO ? bloqueDeEjemplos(ejemplos) : "";
    if (bloque) {
      await motor.ejecutar(bloque);
      // Los usuarios de ejemplo que sume el bloque entran con la clave de la demo.
      await motor.consultar("update miembros set clave_hash = $1 where clave_hash is null and email like '%@clubmas.demo'", [
        hashClave(CLAVE_DEMO),
      ]);
    }
  }
  return motor;
}

// Una sola conexión por proceso, también cuando Next recarga módulos en desarrollo.
const global = globalThis as unknown as { __clubmasDb?: Promise<Motor> };

function motor() {
  if (!global.__clubmasDb) {
    global.__clubmasDb = iniciar().catch((error) => {
      global.__clubmasDb = undefined;
      throw error;
    });
  }
  return global.__clubmasDb;
}

/** Corre una consulta y devuelve las filas. */
export async function sql<T = Fila>(texto: string, parametros: unknown[] = []): Promise<T[]> {
  return (await (await motor()).consultar(texto, parametros)) as T[];
}

/** Corre una consulta y devuelve la primera fila, o null. */
export async function sqlUno<T = Fila>(texto: string, parametros: unknown[] = []): Promise<T | null> {
  return (await sql<T>(texto, parametros))[0] ?? null;
}

/** Borra todo y vuelve a cargar los datos de ejemplo. Solo para la demo. */
export async function reiniciarDatos() {
  const m = await motor();
  await m.ejecutar(`drop table if exists ${TABLAS.join(", ")} cascade`);
  await sembrar(m);
}

/**
 * Paso a real: borra todos los datos de ejemplo, deja las tablas vacías y crea el primer usuario
 * del equipo de Club +. Devuelve el id de ese usuario. No se puede deshacer.
 */
export async function vaciarParaLanzar(d: { nombre: string; email: string; claveHash: string }) {
  const m = await motor();
  await m.ejecutar(`drop table if exists ${TABLAS.join(", ")} cascade`);
  await crearTablas(m);
  const fila = await m.consultar(
    "insert into miembros (email, nombre, rol, clave_hash) values ($1, $2, 'admin', $3) returning id",
    [d.email, d.nombre, d.claveHash],
  );
  return Number(fila[0].id);
}

export function usaBaseLocal() {
  return !process.env.DATABASE_URL;
}
