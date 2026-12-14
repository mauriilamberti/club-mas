import Link from "next/link";
import { accionRecuperar } from "@/app/acciones";
import { Formulario } from "@/components/formularios";

export const metadata = { title: "Olvidé mi clave", robots: { index: false } };

export default async function Recuperar({ searchParams }: { searchParams: Promise<{ enviado?: string }> }) {
  const { enviado } = await searchParams;
  return (
    <div className="angosta columna cuerpo entra">
      <div>
        <h1 className="titulo">Olvidé mi clave<span className="punto">.</span></h1>
        <p className="parrafo" style={{ marginTop: 6 }}>
          {enviado
            ? "Si ese correo tiene una cuenta, te mandamos un enlace para elegir una clave nueva. Vale una hora."
            : "Escribí el correo con el que entrás al panel y te mandamos un enlace para elegir una clave nueva."}
        </p>
      </div>
      {enviado ? (
        <Link href="/ingresar" className="boton secundario ancho">Volver a Ingresar</Link>
      ) : (
        <Formulario accion={accionRecuperar} enviar="Mandame el enlace">
          <label className="campo">
            Correo electrónico
            <input type="email" name="email" autoComplete="username" required maxLength={120} />
          </label>
        </Formulario>
      )}
    </div>
  );
}
