import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { proyectoPorSlug } from "@/lib/datos";
import { urlBase } from "@/lib/config";
import { pesos } from "@/lib/formato";

/**
 * Imagen para compartir: azul marino, con la frase y la barra.
 * - Cuadrada (1080) para mandar por WhatsApp desde el panel.
 * - ?formato=og (1200×630) para la vista previa cuando alguien pega el link.
 * - ?momento=curso|completa|rendida elige el texto; por defecto, el estado real.
 */

const fuente = (peso: number) => readFile(join(process.cwd(), "assets", "fonts", `poppins-latin-${peso}-normal.woff`));
const fuentes = Promise.all([fuente(800), fuente(400)]);

export async function GET(pedido: Request, { params }: { params: Promise<{ slug: string }> }) {
  const p = await proyectoPorSlug((await params).slug);
  if (!p || (p.estado !== "publicado" && p.estado !== "finalizado")) return new Response("No encontrado", { status: 404 });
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
  }

  const [negrita, normal] = await fuentes;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0B1628", color: "#fff", padding: 72 * k, fontFamily: "Poppins" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", fontSize: 60 * k, fontWeight: 800, letterSpacing: -2 }}>
            club<span style={{ color: "#4DA3F5" }}>+</span>
          </div>
          <div style={{ display: "flex", fontSize: 32 * k, color: "#C7D2E2" }}>{p.clubNombre}</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", fontSize: (og ? 84 : 92) * k, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>
          {`${inicio}${azul}${fin}`.split(" ").map((palabra, i, todas) => {
            const desde = inicio.trim().split(" ").filter(Boolean).length;
            const hasta = desde + azul.split(" ").length;
            return (
              <span key={i} style={{ color: i >= desde && i < hasta ? "#4DA3F5" : "#fff", marginRight: i < todas.length - 1 ? 22 * k : 0 }}>
                {palabra}
              </span>
            );
          })}
        </div>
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
      fonts: [
        { name: "Poppins", data: negrita, weight: 800, style: "normal" },
        { name: "Poppins", data: normal, weight: 400, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=60" },
    },
  );
}
