import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { MODO_DEMO, urlBase } from "@/lib/config";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "800"],
});

// Todo el sitio lee datos en vivo: nada se genera al compilar.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(urlBase()),
  title: { default: "Club + · Aportá a un proyecto de tu club", template: "%s · Club +" },
  description:
    "Elegí un proyecto de un club de Jujuy, mirá para qué es la plata y aportá en menos de dos minutos. Sin registrarte.",
};

export const viewport: Viewport = { themeColor: "#0B1628" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={poppins.variable}>
      <body>
        {MODO_DEMO && (
          <div className="aviso-demo">
            <b>Demo.</b> Los clubes, las personas y los montos son de ejemplo. No se cobra plata real.
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
