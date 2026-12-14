import { historial } from "@/lib/control";
import { fechaCorta } from "@/lib/formato";

export default async function Historial() {
  const lista = await historial();
  return (
    <section className="columna">
      <h1 className="titulo">Historial<span className="punto">.</span></h1>
      <p className="parrafo">Lo que hizo el equipo de Club + desde este panel: quién, qué y cuándo. No se puede editar ni borrar.</p>
      <div className="desplaza">
        <table className="tabla">
          <thead><tr><th>Fecha</th><th>Quién</th><th>Qué hizo</th><th>Detalle</th></tr></thead>
          <tbody>
            {lista.map((h) => (
              <tr key={h.id}>
                <td style={{ whiteSpace: "nowrap" }}>{fechaCorta(h.creado_el)} {new Date(h.creado_el).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Jujuy" })}</td>
                <td>{h.quien}</td>
                <td><b className="fuerte">{h.accion}</b></td>
                <td className="gris">{h.detalle}</td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={4}>Todavía no hay acciones registradas.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
