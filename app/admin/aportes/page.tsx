import Link from "next/link";
import { ESTADOS_APORTE, buscarAportes, clubesAdmin, nombreMedio } from "@/lib/datos";
import { fechaCorta, pesos } from "@/lib/formato";

type Filtros = { q?: string; estado?: string; club?: string; medio?: string };

export default async function Aportes({ searchParams }: { searchParams: Promise<Filtros> }) {
  const f = await searchParams;
  const LIMITE = 100;
  const [aportes, clubes] = await Promise.all([
    buscarAportes({ q: f.q, estado: f.estado, clubId: Number(f.club) || undefined, medio: f.medio }, LIMITE),
    clubesAdmin(),
  ]);
  const consulta = new URLSearchParams();
  for (const k of ["q", "estado", "club", "medio"] as const) if (f[k]) consulta.set(k, f[k]!);
  const total = aportes.filter((a) => a.estado === "confirmado").reduce((s, a) => s + a.monto, 0);

  return (
    <section className="columna">
      <h1 className="titulo">Aportes<span className="punto">.</span></h1>
      <form className="acciones" style={{ alignItems: "flex-end" }}>
        <label className="campo">
          Nombre, DNI o correo
          <input type="search" name="q" defaultValue={f.q ?? ""} placeholder="Buscar" />
        </label>
        <label className="campo">
          Estado
          <select name="estado" defaultValue={f.estado ?? ""}>
            <option value="">Todos</option>
            {Object.entries(ESTADOS_APORTE).map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
          </select>
        </label>
        <label className="campo">
          Medio
          <select name="medio" defaultValue={f.medio ?? ""}>
            <option value="">Todos</option>
            <option value="mercadopago">Mercado Pago</option>
            <option value="transferencia">Transferencia</option>
            <option value="efectivo">Efectivo</option>
          </select>
        </label>
        <label className="campo">
          Club
          <select name="club" defaultValue={f.club ?? ""}>
            <option value="">Todos</option>
            {clubes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
        <button className="boton chico-b">Buscar</button>
        <a className="boton secundario chico-b" href={`/admin/aportes/exportar?${consulta}`}>Descargar para Excel</a>
      </form>

      <p className="chico">
        {aportes.length === LIMITE ? `Se muestran los últimos ${LIMITE}; la descarga los trae todos.` : `${aportes.length} aportes.`}
        {" "}Confirmados en esta lista: <b className="fuerte">{pesos(total)}</b>. Tocá un nombre para confirmar, rechazar, anular o corregir ese aporte.
      </p>

      <div className="desplaza">
        <table className="tabla ancha">
          <thead>
            <tr><th>Fecha</th><th>Quién</th><th>DNI</th><th>Club y proyecto</th><th>Medio</th><th>Estado</th><th className="num">Monto</th></tr>
          </thead>
          <tbody>
            {aportes.map((a) => (
              <tr key={a.id}>
                <td>{fechaCorta(a.creado_el)}</td>
                <td><Link href={`/admin/aportes/${a.id}`} className="fuerte enlace">{a.nombre} {a.apellido}</Link><br /><span className="gris">{a.email}</span></td>
                <td>{a.dni}</td>
                <td>{a.club}<br /><span className="gris">{a.proyecto} · etapa {a.etapa}</span></td>
                <td>{nombreMedio(a.medio)}</td>
                <td className={a.estado === "pendiente" ? "azul" : undefined}>{ESTADOS_APORTE[a.estado]}</td>
                <td className="num">{pesos(a.monto)}</td>
              </tr>
            ))}
            {aportes.length === 0 && <tr><td colSpan={7}>No hay aportes con ese filtro.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
