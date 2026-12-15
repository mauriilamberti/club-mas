import Link from "next/link";
import { VistaCorreo } from "@/components/vista-correo";
import { ultimosCorreos } from "@/lib/datos";
import { hace } from "@/lib/formato";

export default async function Correos() {
  const correos = await ultimosCorreos();
  return (
    <section className="columna media" style={{ margin: 0 }}>
      <h1 className="titulo">Correos<span className="punto">.</span></h1>
      <p className="parrafo">
        Los últimos correos que mandó el sitio. Sin Resend configurado quedan registrados acá y no salen.
      </p>
      <p className="parrafo">
        <Link className="boton secundario" href="/admin/correos/plantillas">Ver todas las plantillas</Link>
      </p>
      {correos.length === 0 && <p className="parrafo">Todavía no se mandó ninguno. Hacé un aporte de prueba y volvé.</p>}
      {correos.map((c) => (
        <details key={c.id} className="pregunta">
          <summary>
            <span>
              {c.asunto}
              <span className="chico" style={{ display: "block", fontWeight: 400 }}>
                Para {c.para} · {hace(c.creado_el)} · {c.enviado ? "enviado" : "registrado, no enviado"}
              </span>
            </span>
          </summary>
          {c.html ? (
            <VistaCorreo html={c.html} titulo={c.asunto} />
          ) : (
            <pre className="correo" style={{ paddingBottom: 16 }}>{c.cuerpo}</pre>
          )}
        </details>
      ))}
    </section>
  );
}
