export function pesos(n: number) {
  return "$" + Math.round(n).toLocaleString("es-AR");
}

/** "2026-12-31" o Date a "31 de diciembre". */
export function fechaLarga(valor: string | Date | null | undefined) {
  if (!valor) return "";
  const d = typeof valor === "string" ? new Date(valor.slice(0, 10) + "T12:00:00") : valor;
  return d.toLocaleDateString("es-AR", { day: "numeric", month: "long", timeZone: "America/Argentina/Jujuy" });
}

export function fechaCorta(valor: string | Date | null | undefined) {
  if (!valor) return "";
  const d = typeof valor === "string" ? new Date(valor.slice(0, 10) + "T12:00:00") : valor;
  return d.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Argentina/Jujuy",
  });
}

export function hace(fecha: Date) {
  const min = Math.max(0, Math.round((Date.now() - fecha.getTime()) / 60000));
  if (min < 2) return "recién";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ayer" : `hace ${d} días`;
}

export function slugificar(texto: string) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Mezcla dos colores hex. t=0 devuelve a, t=1 devuelve b. */
export function mezclar(a: string, b: string, t: number) {
  const canal = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  const x = Math.max(0, Math.min(1, t));
  return `rgb(${[0, 1, 2].map((i) => Math.round(canal(a, i) + (canal(b, i) - canal(a, i)) * x)).join(", ")})`;
}
