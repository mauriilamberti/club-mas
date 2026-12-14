import Link from "next/link";
import { accionEstadoPropuesta } from "@/app/acciones";
import { adminPagoEmpresa } from "@/app/acciones-control";
import { Formulario } from "@/components/formularios";
import { ESTADOS_PROPUESTA, TIPOS_PROPUESTA, propuestas } from "@/lib/datos";
import { hace, pesos } from "@/lib/formato";

export default async function Empresas({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const lista = await propuestas();
  const ok = (await searchParams).ok;
  return (
    <section className="columna">
      <h1 className="titulo">Empresas<span className="punto">.</span></h1>
      <p className="parrafo">
        Propuestas que mandan las empresas desde la página de un proyecto. No se cobran en el sitio: se contacta a la
        empresa, se acuerda con el club y, cuando la empresa transfiere, registrás el pago acá para que sume a la barra.
      </p>
      {ok && <p className="nota fuerte">Pago registrado: ya suma a la barra del proyecto y figura en Aportes.</p>}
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
          {p.estado === "pagada" ? (
            <p className="chico fuerte">
              Pagada: transfirió {pesos(p.pagado ?? 0)}{p.pagada_el ? ` ${hace(new Date(p.pagada_el))}` : ""}. Entró como aporte confirmado.
            </p>
          ) : (
            <form action={accionEstadoPropuesta} className="acciones" style={{ alignItems: "flex-end" }}>
              <input type="hidden" name="id" value={p.id} />
              <label className="campo">
                Estado
                <select name="estado" defaultValue={p.estado}>
                  {Object.entries(ESTADOS_PROPUESTA).filter(([clave]) => clave !== "pagada").map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
                </select>
              </label>
              <button className="boton secundario chico-b">Guardar</button>
            </form>
          )}
          {p.estado === "acordada" && (
            <Formulario accion={adminPagoEmpresa} enviar={p.tipo === "igualacion" ? "Registrar el pago y cerrar la igualación" : "Registrar el pago"}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="nombre" value={p.nombre_visible} />
              <label className="campo">
                Cuánto transfirió al club
                <input type="number" name="monto" min={1} required defaultValue={p.tipo === "igualacion" ? p.igualado || undefined : p.monto} />
                <span className="ayuda">
                  {p.tipo === "igualacion"
                    ? `Lleva igualados ${pesos(p.igualado)} de un tope de ${pesos(p.monto)}. Al registrar el pago la igualación se cierra.`
                    : "Registralo cuando el club confirme que la plata entró a su cuenta."}{" "}
                  Suma a la barra como aporte de empresa.
                </span>
              </label>
            </Formulario>
          )}
        </div>
      ))}
    </section>
  );
}
