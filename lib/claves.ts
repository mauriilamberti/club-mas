import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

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

/**
 * Cifra un dato sensible antes de guardarlo en la base (las credenciales de Mercado Pago de cada entidad).
 * La llave sale de SESSION_SECRET: si esa variable cambia, las entidades tienen que volver a conectar su cuenta.
 */
export function cifrar(texto: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", llave(), iv);
  const cuerpo = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), cuerpo].map((b) => b.toString("base64url")).join(".");
}

/** Devuelve null si el dato no se puede leer (llave distinta o dato alterado). */
export function descifrar(guardado: string | null) {
  const [iv, sello, cuerpo] = (guardado ?? "").split(".").map((x) => Buffer.from(x, "base64url"));
  if (!iv || !sello || !cuerpo || iv.length !== 12) return null;
  try {
    const d = createDecipheriv("aes-256-gcm", llave(), iv);
    d.setAuthTag(sello);
    return Buffer.concat([d.update(cuerpo), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

function llave() {
  return createHash("sha256").update(`cifrado:${secreto()}`).digest();
}
