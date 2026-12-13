import Link from "next/link";
import { firmaValida } from "@/lib/claves";
import { darDeBaja } from "@/lib/datos";

export const metadata = { title: "Avisos por correo" };

export default async function Baja({ searchParams }: { searchParams: Promise<{ c?: string; f?: string }> }) {
  const { c = "", f = "" } = await searchParams;
  const valido = c !== "" && firmaValida("baja:" + c.toLowerCase(), f);
  if (valido) await darDeBaja(c);
  return (
    <div className="angosta columna cuerpo entra" style={{ paddingTop: 40 }}>
      <h1 className="titulo">{valido ? "Listo, no te escribimos más." : "El enlace no es válido."}</h1>
      <p className="parrafo">
        {valido
          ? `Dimos de baja ${c} de los avisos de Club +. Tus aportes siguen contando igual.`
          : "Usá el enlace que viene al pie de los correos de Club +."}
      </p>
      <Link href="/" className="boton secundario ancho">Ir al inicio</Link>
    </div>
  );
}
