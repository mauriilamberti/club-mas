import "server-only";
import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { hashClave } from "./claves";
import { CLAVE_DEMO } from "./config";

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
const MIGRACIONES: [string, string][] = [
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
];

function leerSql(...partes: string[]) {
  return readFileSync(join(process.cwd(), "supabase", ...partes), "utf8");
}

async function crearMotor(): Promise<Motor> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    // prepare:false es necesario con el pooler de Supabase en modo transacción.
    const sql = postgres(url, { prepare: false, max: 5, onnotice: () => {} });
    return {
      consultar: async (texto, parametros = []) =>
        (await sql.unsafe(texto, parametros as never[])) as unknown as Fila[],
      ejecutar: async (texto) => {
        await sql.unsafe(texto);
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

async function sembrar(motor: Motor) {
  await motor.ejecutar(leerSql("migrations", "0001_esquema.sql"));
  for (const [archivo] of MIGRACIONES) await motor.ejecutar(leerSql("migrations", archivo));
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
  for (const [archivo, falta] of MIGRACIONES) {
    const fila = await motor.consultar(`select (${falta}) as falta`);
    if (fila[0]?.falta) await motor.ejecutar(leerSql("migrations", archivo));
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

export function usaBaseLocal() {
  return !process.env.DATABASE_URL;
}
