import Link from "next/link";
import { adminBorrarDatos } from "@/app/acciones-control";
import { datosDePersona } from "@/lib/control";
import { pesos } from "@/lib/formato";
import { Formulario } from "@/components/formularios";

type Props = { searchParams: Promise<{ email?: string; borrado?: string }> };

export default async function Datos({ searchParams }: Props) {
  const { email = "", borrado } = await searchParams;
  const correo = email.trim().toLowerCase();
  const d = correo ? await datosDePersona(correo) : null;
  const hay = d ? d.aportes > 0 || d.socio !== null || d.correos > 0 : false;

  return (
    <>
      <section className="columna">
        <h1 className="titulo">Datos personales<span className="punto">.</span></h1>
        <p className="parrafo">
          Cuando una persona pide saber qué datos suyos guarda Club +, o pide que se borren, lo resolvés acá con su
          correo. Es un derecho que le da la ley de datos personales y hay que responderle.
        </p>
        {borrado !== undefined && (
          <p className="nota fuerte">
            Listo: se borraron sus datos. {borrado} aporte{borrado === "1" ? "" : "s"} quedaron sin nombre, DNI ni correo.
          </p>
        )}
        <form className="acciones" style={{ alignItems: "flex-end" }}>
          <label className="campo" style={{ flex: 1 }}>
            Correo de la persona
            <input type="email" name="email" required defaultValue={correo} />
          </label>
          <button className="boton chico-b">Buscar</button>
        </form>
      </section>

      {d && !hay && <p className="parrafo">No hay nada guardado con ese correo.</p>}

      {d && hay && (
        <>
          <section className="columna">
            <h2 className="titulo">Lo que hay guardado<span className="punto">.</span></h2>
            <div style={{ borderTop: "2px solid var(--marino)" }}>
              <div className="fila"><span className="gris">Nombre con el que aportó</span><span>{d.nombres.filter(Boolean).join(", ") || "Sin nombre"}</span></div>
              <div className="fila"><span className="gris">Aportes</span><span>{d.aportes} ({d.confirmados} confirmados, {pesos(d.total)})</span></div>
              <div className="fila"><span className="gris">Club + Socios</span><span>{d.socio ? `Socio N.º ${String(d.socio).padStart(5, "0")}` : "No entró a su credencial"}</span></div>
              <div className="fila"><span className="gris">Correos que le mandamos</span><span>{d.correos}</span></div>
              <div className="fila"><span className="gris">Pidió no recibir más correos</span><span>{d.baja ? "Sí" : "No"}</span></div>
            </div>
            <p className="chico">
              Para mandarle el detalle, <Link className="enlace" href={`/admin/aportes?q=${encodeURIComponent(correo)}`}>abrí sus aportes</Link> y
              descargalos para Excel: ahí están fecha, monto, DNI y proyecto de cada uno.
            </p>
          </section>

          <section className="columna">
            <h2 className="titulo">Borrar sus datos<span className="punto">.</span></h2>
            <p className="parrafo">
              Los aportes no se borran, porque son parte de las cuentas de cada proyecto y de la rendición, pero quedan
              sin nombre, DNI ni correo, y dejan de verse en el muro. También se borran sus comprobantes de
              transferencia, su credencial de socio, sus consultas de Club + Servicios, sus datos de contacto en
              propuestas de empresa y el registro de los correos que le mandamos.
            </p>
            <Formulario accion={adminBorrarDatos} enviar="Borrar sus datos personales" secundario>
              <input type="hidden" name="email" value={correo} />
              <label className="casilla"><input type="checkbox" name="entiendo" /> Entiendo que no se puede deshacer</label>
            </Formulario>
          </section>
        </>
      )}
    </>
  );
}
