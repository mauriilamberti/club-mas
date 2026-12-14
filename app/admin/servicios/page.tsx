import { accionConsultaServicio } from "@/app/acciones";
import { hace } from "@/lib/formato";
import { ESTADOS_CONSULTA, NECESIDADES, TIPOS_CONSULTA, consultas } from "@/lib/servicios";

/** Consultas que llegan desde la página pública de Club + Servicios. */
export default async function ServiciosAdmin({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const lista = await consultas();
  const ok = (await searchParams).ok;
  return (
    <section className="columna">
      <h1 className="titulo">Servicios<span className="punto">.</span></h1>
      <p className="parrafo">
        Entidades que piden ayuda para poner al día sus papeles y ordenar sus cuentas. Llegan desde la página Club + Servicios.
        Acá las seguís: a quién ya llamaste, cuáles están en curso y qué se acordó.
      </p>
      {ok && <p className="nota fuerte">Guardado.</p>}
      {lista.length === 0 && <p className="parrafo">Todavía no llegó ninguna consulta.</p>}
      {lista.map((c) => (
        <div key={c.id} className={`bloque${c.estado === "nueva" ? " azul-b" : ""}`}>
          <div>
            <p className="chico">{TIPOS_CONSULTA[c.tipo] ?? c.tipo}{c.ciudad ? ` · ${c.ciudad}` : ""} · {hace(new Date(c.creado_el))}</p>
            <p className="subtitulo">{c.entidad}</p>
          </div>
          <div>
            <div className="fila"><span className="gris">Contacto</span><span>{[c.contacto, c.email, c.telefono].filter(Boolean).join(" · ")}</span></div>
            <div className="fila">
              <span className="gris">Necesita</span>
              <span style={{ textAlign: "right" }}>{c.necesita ? c.necesita.split(",").map((n) => NECESIDADES[n] ?? n).join(" · ") : "No marcó nada"}</span>
            </div>
          </div>
          {c.mensaje && <p className="parrafo">{c.mensaje}</p>}
          <form action={accionConsultaServicio} className="columna" style={{ gap: 10 }}>
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="entidad" value={c.entidad} />
            <label className="campo">
              Nota interna
              <textarea name="nota" rows={2} maxLength={500} defaultValue={c.nota} placeholder="Qué se habló, qué falta, quién lo sigue" />
            </label>
            <div className="acciones" style={{ alignItems: "flex-end" }}>
              <label className="campo">
                Estado
                <select name="estado" defaultValue={c.estado}>
                  {Object.entries(ESTADOS_CONSULTA).map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
                </select>
              </label>
              <button className="boton secundario chico-b">Guardar</button>
            </div>
          </form>
        </div>
      ))}
    </section>
  );
}
