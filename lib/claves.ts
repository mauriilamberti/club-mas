import { randomBytes, scryptSync, timingSafeEqual, createHmac } from "node:crypto";

export function hashClave(clave: string) {
  const sal = randomBytes(16).toString("hex");
  return `${sal}:${scryptSync(clave, sal, 32).toString("hex")}`;
}

export function claveCorrecta(clave: string, guardado: string | null) {
  if (!guardado) return false;
  const [sal, hash] = guardado.split(":");
  if (!sal || !hash) return false;
  const calculado = scryptSync(clave, sal, 32);
  const esperado = Buffer.from(hash, "hex");
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}

function secreto() {
  const s = process.env.SESSION_SECRET;
  if (s) return s;
  if (process.env.MODO_DEMO === "false")
    throw new Error("Falta SESSION_SECRET: definila antes de salir del modo demo.");
  return "clubmas-demo-secreto-inseguro";
}

/** Firma un texto para que no se pueda alterar (cookies de sesión, enlaces de baja). */
export function firmar(texto: string) {
  return createHmac("sha256", secreto()).update(texto).digest("hex").slice(0, 32);
}

export function firmaValida(texto: string, firma: string) {
  const esperada = Buffer.from(firmar(texto));
  const recibida = Buffer.from(firma);
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida);
}
