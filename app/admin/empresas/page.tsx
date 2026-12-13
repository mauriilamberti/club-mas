import Link from "next/link";
import { accionEstadoPropuesta } from "@/app/acciones";
import { ESTADOS_PROPUESTA, TIPOS_PROPUESTA, propuestas } from "@/lib/datos";
import { hace, pesos } from "@/lib/formato";

export default async function Empresas() {
  const lista = await propuestas();
  return (
    <section className="columna">
      <h1 className="titulo">Empresas<span className="punto">.</span></h1>
      <p className="parrafo">
        Propuestas que mandan las empresas desde la página de un proyecto. No se cobran en el sitio: se contacta a la
        empresa, se acuerda con el club y el aporte entra cuando la empresa transfiere y el club lo confirma.
      </p>
      {lista.length === 0 && <p className="parrafo">Todavía no llegó ninguna propuesta.</p>}
      {lista.map((p) => (
        <div key={p.id} className={`bloque${p.estado === "nueva" ? " azul-b" : ""}`}>
          <div>
            <p className="chico">{TIPOS_PROPUESTA[p.tipo]} · {hace(new Date(p.creado_el))}</p>
            <p className="subtitulo">{p.nombre_visible}</p>
            <p className="chico"><Link href={`/proyectos/${p.slug}`} className="enlace">{p.proyecto}</Link> · {p.club}</p>
          </div>
          <div>
            <div className="fila">
              <span className="gris">{p.tipo === "igualacion" ? "Iguala los aportes hasta" : "Monto"}</span><b>{pesos(p.monto)}</b>
            </div>
            <div className="fila"><span className="gris">Razón social y CUIT</span><span>{[p.razon_social, p.cuit].filter(Boolean).join(" · ") || "Sin cargar"}</span></div>
            <div className="fila"><span className="gris">Contacto</span><span>{[p.contacto, p.email, p.telefono].filter(Boolean).join(" · ")}</span></div>
          </div>
          <form action={accionEstadoPropuesta} className="acciones" style={{ alignItems: "flex-end" }}>
            <input type="hidden" name="id" value={p.id} />
            <label className="campo">
              Estado
              <select name="estado" defaultValue={p.estado}>
                {Object.entries(ESTADOS_PROPUESTA).map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
              </select>
            </label>
            <button className="boton secundario chico-b">Guardar</button>
          </form>
        </div>
      ))}
    </section>
  );
}
