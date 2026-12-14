import "server-only";
import sharp from "sharp";

/**
 * Todo archivo que sube alguien pasa por acá antes de guardarse.
 * - Se mira el contenido real (los primeros bytes), no la extensión ni el tipo que declara el navegador.
 * - Las imágenes se vuelven a generar: se guarda una copia nueva, sin datos de ubicación ni nada escondido.
 * - Los PDF con contenido activo (programas, archivos adjuntos, acciones automáticas) se rechazan.
 * - El nombre lo pone el sitio; el que trae el archivo se descarta.
 */

export const PESO_MAXIMO = 4 * 1024 * 1024;
const LADO_MAXIMO = 2000;
const PIXELES_MAXIMOS = 40_000_000;

export type TipoReal = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

/** Tipo según los primeros bytes. Null si no es ninguno de los permitidos. */
export function tipoReal(b: Uint8Array): TipoReal | null {
  const empieza = (...bytes: number[]) => bytes.every((x, i) => b[i] === x);
  if (empieza(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (empieza(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (empieza(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  if (empieza(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf";
  return null;
}

/** Cosas que un comprobante o una factura no necesitan y que sirven para atacar a quien abre el PDF. */
const PDF_ACTIVO = /\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction|AA|RichMedia|XFA|GoToR|GoToE|SubmitForm|ImportData)\b/;

export class ArchivoRechazado extends Error {}

export interface ArchivoLimpio {
  contenido: Buffer;
  tipo: TipoReal;
  nombre: string;
}

export async function limpiarArchivo(original: Buffer, opciones: { soloImagen?: boolean } = {}): Promise<ArchivoLimpio> {
  if (original.length > PESO_MAXIMO) throw new ArchivoRechazado("El archivo pesa más de 4 MB.");
  const tipo = tipoReal(original);
  if (!tipo) throw new ArchivoRechazado("El archivo tiene que ser una foto (JPG, PNG o WebP) o un PDF.");
  const sello = new Date().toISOString().slice(0, 10);

  if (tipo === "application/pdf") {
    if (opciones.soloImagen) throw new ArchivoRechazado("Tiene que ser una imagen (JPG, PNG o WebP).");
    const texto = original.toString("latin1");
    if (!texto.includes("%%EOF")) throw new ArchivoRechazado("El PDF está dañado o incompleto. Probá con una foto o una captura.");
    if (PDF_ACTIVO.test(texto) || /\/Encrypt\b/.test(texto))
      throw new ArchivoRechazado("Ese PDF tiene contenido que no podemos aceptar (formularios, adjuntos o clave). Subí una foto o una captura de pantalla.");
    return { contenido: original, tipo, nombre: `documento-${sello}.pdf` };
  }

  // Imagen: se decodifica y se vuelve a generar. Si no es una imagen de verdad, acá falla.
  try {
    const entrada = sharp(original, { limitInputPixels: PIXELES_MAXIMOS, failOn: "error" });
    const meta = await entrada.metadata();
    if (!meta.width || !meta.height) throw new Error("sin tamaño");
    const base = entrada.rotate().resize({ width: LADO_MAXIMO, height: LADO_MAXIMO, fit: "inside", withoutEnlargement: true });
    // Con transparencia (escudos) se conserva en PNG; el resto va a JPG.
    if (meta.hasAlpha) {
      return { contenido: await base.png({ compressionLevel: 9 }).toBuffer(), tipo: "image/png", nombre: `imagen-${sello}.png` };
    }
    return { contenido: await base.jpeg({ quality: 84, mozjpeg: true }).toBuffer(), tipo: "image/jpeg", nombre: `imagen-${sello}.jpg` };
  } catch {
    throw new ArchivoRechazado("No pudimos leer esa imagen. Probá con otra foto o con una captura de pantalla.");
  }
}
