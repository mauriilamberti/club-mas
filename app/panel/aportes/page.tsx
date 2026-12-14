import { MONTO_MINIMO } from "@/lib/config";
import { cargarAporteManual, confirmarTransferencia, rechazarTransferencia } from "@/app/acciones";
import { aportesDeProyectoActivo, nombreMedio } from "@/lib/datos";
import { hace, pesos } from "@/lib/formato";
import { Formulario } from "@/components/formularios";
import { Actualizar } from "@/components/panel";
import { contextoPanel } from "../comun";

export default async function Aportes() {
  const { activo: p } = await contextoPanel();
  if (!p) return <p className="parrafo">Cuando el proyecto esté publicado vas a ver acá los aportes.</p>;
  // Con la etapa completa, lo que entra ya es de la etapa siguiente: se muestra junto.
  const [pendientes, confirmados] = await Promise.all([
    aportesDeProyectoActivo(p, "pendiente"),
    aportesDeProyectoActivo(p, "confirmado"),
  ]);

  return (
    <>
      <Actualizar />
      <h1 className="titulo">Aportes<span className="punto">.</span></h1>

      {pendientes.length > 0 && (
        <section>
          <h2 className="rotulo" style={{ marginBottom: 4 }}>Por confirmar</h2>
          {pendientes.map((a) => (
            <div key={a.id} className="bloque azul-b" style={{ paddingTop: 12, paddingBottom: 14 }}>
              <div className="fila" style={{ border: 0, padding: 0, fontSize: 16, fontWeight: 600 }}>
                <span>{a.nombre} {a.apellido}</span>
                <span>{pesos(a.monto)}</span>
              </div>
              <p className="chico">
                Transferencia · DNI {a.dni} · {hace(a.creadoEl)}
                {a.comprobanteId ? (
                  <> · <a className="enlace" href={`/api/archivos/${a.comprobanteId}`} target="_blank">ver comprobante</a></>
                ) : (
                  " · sin comprobante (dato de ejemplo)"
                )}
              </p>
              <form className="dos">
                <input type="hidden" name="id" value={a.id} />
                <input type="text" name="motivo" maxLength={200} className="suelto" style={{ gridColumn: "1 / -1" }} aria-label="Motivo si no llegó" placeholder="Si no llegó, contale por qué (le llega por correo)" />
                <button formAction={confirmarTransferencia} className="boton chico-b">Llegó, confirmar</button>
                <button formAction={rechazarTransferencia} className="boton secundario chico-b">No llegó</button>
              </form>
            </div>
          ))}
        </section>
      )}

      {(p.etapaEstado === "en_curso" || p.adelanta) && (
        <details>
          <summary className="boton secundario ancho" style={{ listStyle: "none" }}>Cargar un aporte en efectivo o transferencia</summary>
          <div className="bloque" style={{ marginTop: 14, paddingTop: 14 }}>
            {p.adelanta && <p className="chico">La etapa {p.etapaNumero} ya está completa: este aporte suma a la etapa {p.etapaNumero + 1}.</p>}
            <Formulario accion={cargarAporteManual} enviar="Guardar aporte">
              <input type="hidden" name="proyecto" value={p.id} />
              <div className="dos">
                <label className="campo">Monto<input type="number" name="monto" placeholder="$" min={MONTO_MINIMO} required /></label>
                <label className="campo">
                  Medio
                  <select name="medio" defaultValue="efectivo">
                    <option value="efectivo">Efectivo</option>
                    <option value="transferencia">Transferencia</option>
                  </select>
                </label>
              </div>
              <div className="dos">
                <label className="campo">Nombre o empresa<input type="text" name="nombre" required maxLength={60} /></label>
                <label className="campo">Apellido<input type="text" name="apellido" maxLength={60} /></label>
              </div>
              <div className="dos">
                <label className="campo">DNI<input type="text" name="dni" inputMode="numeric" maxLength={10} /></label>
                <label className="campo">Correo<input type="email" name="email" maxLength={120} placeholder="Para la constancia" /></label>
              </div>
              <label className="casilla"><input type="checkbox" name="empresa" /> Es una empresa</label>
              <label className="casilla"><input type="checkbox" name="anonimo" /> No mostrar el nombre en el sitio</label>
              <label className="campo">
                Comprobante o recibo (opcional)
                <input type="file" name="comprobante" accept="image/jpeg,image/png,image/webp,application/pdf" />
              </label>
            </Formulario>
          </div>
        </details>
      )}

      <section>
        <h2 className="rotulo" style={{ marginBottom: 4 }}>Confirmados · {confirmados.length}</h2>
        <div style={{ borderTop: "2px solid var(--marino)" }}>
          {confirmados.length === 0 && <p className="fila gris">Todavía no hay aportes confirmados en esta etapa.</p>}
          {confirmados.map((a) => (
            <div key={a.id} className="fila">
              <span>
                <b style={{ fontWeight: 600 }}>{a.nombre} {a.apellido}</b>
                {a.anonimo && <span className="chico"> · oculto en el sitio</span>}
                <span className="chico" style={{ display: "block" }}>
                  {a.aportante === "empresa" ? "Empresa · " : ""}
                  {nombreMedio(a.medio)}
                  {a.cargadoPor ? `, cargado por ${a.cargadoPor}` : a.resueltoPor ? `, confirmado por ${a.resueltoPor}` : ""}
                </span>
              </span>
              <b>{pesos(a.monto)}</b>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
