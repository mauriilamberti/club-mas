// Reglas del sitio en un solo lugar. Cambiar acá cambia todo el sitio.

/** Montos sugeridos para aportar, iguales en todo el sitio. */
export const MONTOS = [2000, 5000, 10000, 20000];
export const MONTO_POR_DEFECTO = 5000;
export const MONTO_MINIMO = 1000;
export const MONTO_MAXIMO = 5_000_000;

/** Cada etapa dura esta cantidad de días desde que se abre. */
/** Días que tiene el club para rendir una etapa desde que cerró. */
export const DIAS_PARA_RENDIR = 30;
/** Para extender el plazo, la etapa tiene que llevar al menos esta parte de la meta. */
export const MINIMO_PARA_EXTENDER = 0.7;
/** Horas para avisar un error de pago y pedir la devolución. */
export const HORAS_DEVOLUCION = 48;
export const DIAS_POR_ETAPA = 30;

/** Quién puede publicar proyectos: un club, o un deportista independiente (solo o en pareja). */
export const TIPOS_ENTIDAD = { club: "Club", deportista: "Deportista independiente", pareja: "Pareja o dupla" } as const;
export type TipoEntidad = keyof typeof TIPOS_ENTIDAD;
export const esDeportista = (tipo: string) => tipo === "deportista" || tipo === "pareja";
/** La etapa de un deportista cierra estos días antes de la competencia, para que llegue a comprar. */
export const DIAS_ANTES_DE_COMPETIR = 7;
/** Al cargar el proyecto, la competencia tiene que estar al menos a estos días. */
export const DIAS_MINIMOS_A_COMPETENCIA = 15;

/** Comisión que Club + cobra al club sobre lo recaudado. */
export const COMISION = 0.1;

/** La comisión se cobra una sola vez: sobre lo que entró en la etapa, no sobre el sobrante que vino de la anterior. */
export function comisionDe(recaudado: number, arrastre = 0) {
  return Math.round(Math.max(0, recaudado - arrastre) * COMISION);
}

/** Lo que queda después de la compra: recaudado menos comisión de Club + (solo sobre lo nuevo) menos lo gastado. */
export function calcularSobrante(recaudado: number, gastado: number, arrastre = 0) {
  return Math.max(0, recaudado - comisionDe(recaudado, arrastre) - gastado);
}

/**
 * La meta que se publica ya incluye comisiones: presupuesto × este factor,
 * redondeado a miles. Ejemplo: presupuesto $500.000, meta $590.000.
 */
export const FACTOR_META = 1.18;
export function metaDesdePresupuesto(presupuesto: number) {
  return Math.ceil((presupuesto * FACTOR_META) / 1000) * 1000;
}

/**
 * Club + Socios: el nivel depende de a cuántos proyectos distintos aportó la persona.
 */
export const NIVELES_SOCIO = [
  { nivel: 1, nombre: "Socio +", desde: 1 },
  { nivel: 2, nombre: "Socio ++", desde: 2 },
  { nivel: 3, nombre: "Socio +++", desde: 4 },
];
export function nivelSocio(proyectos: number) {
  return [...NIVELES_SOCIO].reverse().find((n) => proyectos >= n.desde) ?? null;
}
export function nombreNivel(nivel: number) {
  return NIVELES_SOCIO.find((n) => n.nivel === nivel)?.nombre ?? "Socio +";
}

/**
 * Modo demo: muestra el aviso de datos de ejemplo, los accesos rápidos al panel
 * y el botón para reiniciar los datos. Se apaga con MODO_DEMO=false.
 */
export const MODO_DEMO = process.env.MODO_DEMO !== "false";

/** Clave de todos los usuarios de ejemplo. */
export const CLAVE_DEMO = "demo1234";

/** Dirección pública del sitio, sin barra final. */
export function urlBase() {
  const explicita = process.env.NEXT_PUBLIC_URL_BASE;
  if (explicita) return explicita.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return `http://localhost:${process.env.PORT ?? 3000}`;
}

export const CORREO_CONTACTO = process.env.CORREO_CONTACTO ?? "[correo de contacto]";

/** Nombre de cada estado de un proyecto, como lo ve el equipo de Club +. */
export const ESTADOS_PROYECTO: Record<string, string> = {
  borrador: "Devuelto al club",
  en_revision: "Por revisar",
  publicado: "Publicado",
  pausado: "En pausa",
  cancelado: "Cancelado",
  finalizado: "Terminado",
};
