import Link from "next/link";
import { VistaCorreo } from "@/components/vista-correo";
import { armarHtml, catalogo } from "@/lib/plantillas";
import { urlBase } from "@/lib/config";

export const metadata = { title: "Plantillas de correo" };

export default function Plantillas() {
  const grupos = catalogo();
  const total = grupos.reduce((s, g) => s + g.muestras.length, 0);
  return (
    <section className="columna media" style={{ margin: 0 }}>
      <p className="chico"><Link href="/admin/correos">← Correos enviados</Link></p>
      <h1 className="titulo">Plantillas de correo<span className="punto">.</span></h1>
      <p className="parrafo">
        Los {total} correos que manda el sitio, con datos de ejemplo. Tocá uno para ver cómo le llega a la persona.
        Todos salen de <strong>avisos@clubmas.ar</strong> con el mismo diseño.
      </p>
      {grupos.map((g) => (
        <div key={g.grupo} style={{ marginTop: 28 }}>
          <h2 className="subtitulo">{g.grupo}</h2>
          {g.muestras.map((m) => (
            <details key={m.clave} id={m.clave} className="pregunta">
              <summary>
                <span>
                  {m.nombre}
                  <span className="chico" style={{ display: "block", fontWeight: 400 }}>{m.cuando}</span>
                </span>
              </summary>
              <p className="chico" style={{ margin: "4px 0 10px" }}>
                Asunto: <strong>{m.correo.asunto}</strong>
              </p>
              <VistaCorreo html={armarHtml(m.correo, `${urlBase()}/baja`)} titulo={m.nombre} />
            </details>
          ))}
        </div>
      ))}
    </section>
  );
}
