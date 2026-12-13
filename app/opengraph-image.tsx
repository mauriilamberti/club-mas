import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { urlBase } from "@/lib/config";

/** Vista previa del sitio cuando alguien pega el link (cada proyecto tiene la suya, con su barra). */
export const alt = "Club +: entre todos somos más club";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fuente = (peso: number) => readFile(join(process.cwd(), "assets", "fonts", `poppins-latin-${peso}-normal.woff`));

export default async function Imagen() {
  const [negrita, normal] = await Promise.all([fuente(800), fuente(400)]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0B1628", color: "#fff", padding: 64, fontFamily: "Poppins" }}>
        <div style={{ display: "flex", fontSize: 56, fontWeight: 800, letterSpacing: -2 }}>
          club<span style={{ color: "#4DA3F5" }}>+</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", fontSize: 96, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>
          <span style={{ marginRight: 24 }}>Entre</span>
          <span style={{ marginRight: 24 }}>todos</span>
          <span style={{ marginRight: 24 }}>somos</span>
          <span style={{ color: "#4DA3F5", marginRight: 24 }}>más</span>
          <span style={{ color: "#4DA3F5" }}>club.</span>
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#C7D2E2" }}>
          Aportá a un proyecto de tu club · {urlBase().replace(/^https?:\/\//, "")}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Poppins", data: negrita, weight: 800 },
        { name: "Poppins", data: normal, weight: 400 },
      ],
    },
  );
}
