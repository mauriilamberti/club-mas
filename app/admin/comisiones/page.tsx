import { adminBorrarMovimientoComision, adminMovimientoComision } from "@/app/acciones-control";
import { cuentasComision, movimientosComision } from "@/lib/control";
import { COMISION } from "@/lib/config";
import { fechaCorta, pesos } from "@/lib/formato";
import { Formulario } from "@/components/formularios";

export default async function Comisiones({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const [cuentas, movimientos] = await Promise.all([cuentasComision(), movimientosComision()]);
  const ok = (await searchParams).ok;
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Jujuy" });
  const total = (campo: "devengada" | "enCurso" | "facturado" | "cobrado") => cuentas.reduce((s, c) => s + c[campo], 0);

  return (
    <>
      <section className="columna">
        <h1 className="titulo">Comisiones<span className="punto">.</span></h1>
        <p className="parrafo">
          La cuenta de cada entidad con Club +: el {Math.round(COMISION * 100)}% de lo que entró en cada etapa. Se puede
          facturar cuando la rendición de la etapa está aprobada. Acá anotás cada factura que emitís y cada pago que
          recibís.
        </p>
        {ok && <p className="nota fuerte">Movimiento registrado.</p>}
        <div className="desplaza">
          <table className="tabla">
            <thead>
              <tr>
                <th>Entidad</th>
                <th className="num">En curso</th>
                <th className="num">Para facturar</th>
                <th className="num">Facturado</th>
                <th className="num">Cobrado</th>
                <th className="num">Falta facturar</th>
                <th className="num">Falta cobrar</th>
              </tr>
            </thead>
            <tbody>
              {cuentas.map((c) => (
                <tr key={c.clubId}>
                  <td>{c.club}</td>
                  <td className="num gris">{pesos(c.enCurso)}</td>
                  <td className="num">{pesos(c.devengada)}</td>
                  <td className="num">{pesos(c.facturado)}</td>
                  <td className="num">{pesos(c.cobrado)}</td>
                  <td className="num">{pesos(Math.max(0, c.devengada - c.facturado))}</td>
                  <td className="num"><b>{pesos(Math.max(0, c.devengada - c.cobrado))}</b></td>
                </tr>
              ))}
              <tr>
                <td><b>Total</b></td>
                <td className="num gris">{pesos(total("enCurso"))}</td>
                <td className="num"><b>{pesos(total("devengada"))}</b></td>
                <td className="num"><b>{pesos(total("facturado"))}</b></td>
                <td className="num"><b>{pesos(total("cobrado"))}</b></td>
                <td className="num"><b>{pesos(cuentas.reduce((s, c) => s + Math.max(0, c.devengada - c.facturado), 0))}</b></td>
                <td className="num"><b>{pesos(cuentas.reduce((s, c) => s + Math.max(0, c.devengada - c.cobrado), 0))}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="chico">
          En curso: comisión estimada de etapas que todavía no se rindieron. Para facturar: etapas con rendición aprobada.
          Cobrado suma los pagos que anotás acá y lo que Mercado Pago ya separó para Club + en cada aporte
          {cuentas.some((c) => c.cobradoMp > 0) ? ` (${pesos(cuentas.reduce((s, c) => s + c.cobradoMp, 0))} hasta hoy)` : ""}: eso no hay que anotarlo.
        </p>
      </section>

      <section className="columna">
        <h2 className="titulo">Anotar una factura o un cobro<span className="punto">.</span></h2>
        <Formulario accion={adminMovimientoComision} enviar="Anotar">
          <div className="dos">
            <label className="campo">
              Entidad
              <select name="club" required defaultValue="">
                <option value="" disabled>Elegir</option>
                {cuentas.map((c) => <option key={c.clubId} value={c.clubId}>{c.club}</option>)}
              </select>
            </label>
            <label className="campo">
              Qué es
              <select name="tipo">
                <option value="factura">Factura que emití</option>
                <option value="cobro">Pago que recibí</option>
              </select>
            </label>
          </div>
          <div className="dos">
            <label className="campo">Monto<input type="number" name="monto" placeholder="$" min={1} required /></label>
            <label className="campo">Fecha<input type="date" name="fecha" defaultValue={hoy} required /></label>
          </div>
          <label className="campo">Nota (número de factura, etapa, medio de pago)<input type="text" name="nota" maxLength={200} /></label>
        </Formulario>
      </section>

      <section className="columna">
        <h2 className="titulo">Movimientos<span className="punto">.</span></h2>
        {movimientos.length === 0 && <p className="parrafo">Todavía no anotaste ninguno.</p>}
        {movimientos.length > 0 && (
          <div className="desplaza">
            <table className="tabla">
              <thead><tr><th>Fecha</th><th>Entidad</th><th>Qué</th><th className="num">Monto</th><th style={{ paddingLeft: 16 }}>Nota</th><th>Quién</th><th></th></tr></thead>
              <tbody>
                {movimientos.map((m) => (
                  <tr key={m.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{fechaCorta(m.fecha)}</td>
                    <td>{m.club}</td>
                    <td>{m.tipo === "factura" ? "Factura" : "Cobro"}</td>
                    <td className="num">{pesos(m.monto)}</td>
                    <td className="gris" style={{ paddingLeft: 16 }}>{m.nota}</td>
                    <td className="gris">{m.quien}</td>
                    <td>
                      <form action={adminBorrarMovimientoComision}>
                        <input type="hidden" name="id" value={m.id} />
                        <button className="boton-texto">Borrar</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
