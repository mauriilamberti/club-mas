import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { archivoPorId, esVisible, proyectoPorSlug } from "@/lib/datos";
import { tipoReal } from "@/lib/archivos";
import { MONTO_MINIMO, urlBase } from "@/lib/config";
import { pesos } from "@/lib/formato";

/**
 * Imagen para compartir: azul marino, con la frase y la barra.
 * - Cuadrada (1080) para mandar por WhatsApp desde el panel.
 * - ?formato=og (1200×630) para la vista previa cuando alguien pega el link.
 * - ?formato=historia (1080×1920) para historias de Instagram y Facebook y estados de WhatsApp.
 * - ?momento=curso|completa|rendida|aporte elige el texto; por defecto, el estado real.
 */

const fuente = (peso: number) => readFile(join(process.cwd(), "assets", "fonts", `poppins-latin-${peso}-normal.woff`));
const fuentes = Promise.all([fuente(800), fuente(400)]);

export async function GET(pedido: Request, { params }: { params: Promise<{ slug: string }> }) {
  const p = await proyectoPorSlug((await params).slug);
  if (!p || !esVisible(p.estado)) return new Response("No encontrado", { status: 404 });
  const consulta = new URL(pedido.url).searchParams;
  const og = consulta.get("formato") === "og";
  const momento = consulta.get("momento") ?? (p.completa ? "completa" : "curso");
  const [ancho, alto] = og ? [1200, 630] : [1080, 1080];
  const k = og ? 0.8 : 1;
  const dominio = urlBase().replace(/^https?:\/\//, "");

  let inicio = "Faltan ";
  let azul = pesos(p.falta);
  let fin = ` para ${p.necesidad}.`;
  let pie = `${p.pct}% · aportá en ${dominio}`;
  let llenos = Math.round(p.pct / 10);
  if (momento === "completa") {
    [inicio, azul, fin] = ["Llegamos. ", `Etapa ${p.etapaNumero} completa.`, " Gracias a todos."];
    pie = `100% · ${dominio}`;
    llenos = 10;
  } else if (momento === "rendida") {
    [inicio, azul, fin] = ["Ya se compró. ", "Mirá las fotos", " y en qué se usó la plata."];
    pie = `Rendición y fotos en ${dominio}`;
    llenos = 10;
  } else if (momento === "aporte" && !p.completa) {
    [inicio, azul, fin] = ["Yo ya aporté. ", `Faltan ${pesos(p.falta)}`, ` para ${p.necesidad}. ¿Te sumás?`];
  }

  const [negrita, normal] = await fuentes;
  const tipografias = [
    { name: "Poppins", data: negrita, weight: 800 as const, style: "normal" as const },
    { name: "Poppins", data: normal, weight: 400 as const, style: "normal" as const },
  ];
  const palabras = (tamano: number, separacion: number) => (
    <div style={{ display: "flex", flexWrap: "wrap", fontSize: tamano, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>
      {`${inicio}${azul}${fin}`.split(" ").map((palabra, i, todas) => {
        const desde = inicio.trim().split(" ").filter(Boolean).length;
        const hasta = desde + azul.split(" ").length;
        return (
          <span key={i} style={{ color: i >= desde && i < hasta ? "#4DA3F5" : "#fff", marginRight: i < todas.length - 1 ? separacion : 0 }}>
            {palabra}
          </span>
        );
      })}
    </div>
  );

  if (consulta.get("formato") === "historia") {
    const escudo = await escudoComoDato(p.clubEscudoId);
    // Arriba y abajo quedan libres: ahí las aplicaciones ponen el nombre de la cuenta y la caja de respuesta.
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0B1628", color: "#fff", padding: "270px 84px 300px", fontFamily: "Poppins" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            {escudo && (
              <div style={{ display: "flex", width: 148, height: 148, marginRight: 32, padding: 16, background: "#fff", borderRadius: 28 }}>
                {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                <img src={escudo} width={116} height={116} style={{ objectFit: "contain" }} />
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <div style={{ display: "flex", fontSize: 30, color: "#8FA3BF", letterSpacing: 3 }}>{p.completa ? "LO LOGRAMOS EN" : "UN PROYECTO DE"}</div>
              <div style={{ display: "flex", fontSize: 50, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>{p.clubNombre}</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 40, color: "#C7D2E2", marginBottom: 28, lineHeight: 1.25 }}>{p.titulo}</div>
            {palabras(108, 26)}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20 }}>
              <div style={{ display: "flex", fontSize: 76, fontWeight: 800, letterSpacing: -2 }}>{momento === "curso" || momento === "aporte" ? p.pct : 100}%</div>
              <div style={{ display: "flex", fontSize: 32, color: "#C7D2E2" }}>{`${pesos(p.recaudado)} de ${pesos(p.meta)}`}</div>
            </div>
            <div style={{ display: "flex" }}>
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} style={{ flex: 1, height: 36, marginRight: i < 9 ? 12 : 0, background: i < llenos ? "#4DA3F5" : "#243449" }} />
              ))}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 30, color: "#8FA3BF" }}>{momento === "rendida" ? "Mirá la rendición en" : `Aportá desde ${pesos(MONTO_MINIMO)} en`}</div>
              <div style={{ display: "flex", fontSize: 46, fontWeight: 800, color: "#4DA3F5", letterSpacing: -1 }}>{dominio}</div>
            </div>
            <div style={{ display: "flex", fontSize: 68, fontWeight: 800, letterSpacing: -2 }}>
              club<span style={{ color: "#4DA3F5" }}>+</span>
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1920, fonts: tipografias, headers: { "Cache-Control": "public, max-age=60" } },
    );
  }

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0B1628", color: "#fff", padding: 72 * k, fontFamily: "Poppins" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", fontSize: 60 * k, fontWeight: 800, letterSpacing: -2 }}>
            club<span style={{ color: "#4DA3F5" }}>+</span>
          </div>
          <div style={{ display: "flex", fontSize: 32 * k, color: "#C7D2E2" }}>{p.clubNombre}</div>
        </div>
        {palabras((og ? 84 : 92) * k, 22 * k)}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex" }}>
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} style={{ flex: 1, height: 28 * k, marginRight: i < 9 ? 10 : 0, background: i < llenos ? "#4DA3F5" : "#243449" }} />
            ))}
          </div>
          <div style={{ display: "flex", marginTop: 22 * k, fontSize: 34 * k, color: "#C7D2E2" }}>{pie}</div>
        </div>
      </div>
    ),
    {
      width: ancho,
      height: alto,
      fonts: tipografias,
      headers: { "Cache-Control": "public, max-age=60" },
    },
  );
}

/** El escudo del club como imagen incrustada, o null si no tiene. */
async function escudoComoDato(id: string | null) {
  if (!id) return null;
  const archivo = await archivoPorId(id);
  if (!archivo || !archivo.publico) return null;
  const contenido = Buffer.from(archivo.contenido);
  const tipo = tipoReal(contenido) ?? (archivo.tipo === "image/svg+xml" ? "image/svg+xml" : null);
  if (!tipo || tipo === "application/pdf") return null;
  return `data:${tipo};base64,${contenido.toString("base64")}`;
}
