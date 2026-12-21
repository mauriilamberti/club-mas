import Link from "next/link";
import { confirmarBaja } from "@/app/acciones";
import { firmaValida } from "@/lib/claves";

export const metadata = { title: "Avisos por correo", robots: { index: false } };

type Props = { searchParams: Promise<{ c?: string; f?: string; listo?: string }> };

/**
 * Baja de los avisos. Abrir el enlace solo muestra la pregunta: la baja se anota cuando la persona
 * aprieta el botón, así un filtro de correo que revisa enlaces no da de baja a nadie sin querer.
 */
export default async function Baja({ searchParams }: Props) {
  const { c = "", f = "", listo } = await searchParams;
  const valido = c !== "" && firmaValida("baja:" + c.toLowerCase(), f);
  const hecho = valido && listo === "1";
  return (
    <div className="angosta columna cuerpo entra" style={{ paddingTop: 40 }}>
      <h1 className="titulo">
        {!valido ? "El enlace no es válido." : hecho ? "Listo, no te escribimos más." : "¿Dejamos de escribirte?"}
      </h1>
      <p className="parrafo">
        {!valido
          ? "Usá el enlace que viene al pie de los correos de Club +."
          : hecho
            ? `Dimos de baja ${c} de los avisos de Club +. Tus aportes siguen contando igual.`
            : `Vamos a dejar de mandar avisos de Club + a ${c}. Las constancias de tus aportes te siguen llegando.`}
      </p>
      {valido && !hecho && (
        <form action={confirmarBaja}>
          <input type="hidden" name="c" value={c} />
          <input type="hidden" name="f" value={f} />
          <button type="submit" className="boton ancho">Sí, no me escriban más</button>
        </form>
      )}
      <Link href="/" className="boton secundario ancho">Ir al inicio</Link>
    </div>
  );
}
