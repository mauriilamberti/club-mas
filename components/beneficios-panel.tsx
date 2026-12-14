import { accionActivarBeneficio, accionResolverBeneficio } from "@/app/acciones";
import { NIVELES_SOCIO, nombreNivel } from "@/lib/config";
import { fechaCorta } from "@/lib/formato";
import type { Beneficio } from "@/lib/socios";

/** Lista de beneficios con el botón para pausar o volver a publicar. */
export function ListaBeneficios({ lista, admin = false }: { lista: Beneficio[]; admin?: boolean }) {
  return (
    <>
      {lista.map((b) => (
        <div key={b.id} className="bloque">
          <div>
            <p className="chico">
              {b.ofrece} · {nombreNivel(b.nivelMinimo)}{b.nivelMinimo < 3 ? " en adelante" : ""}
              {b.vence ? ` · hasta el ${fechaCorta(b.vence)}` : ""}
            </p>
            <p className="subtitulo">{b.titulo}</p>
            {b.detalle && <p className="parrafo">{b.detalle}</p>}
          </div>
          {b.estado === "pendiente" && admin && (
            <form action={accionResolverBeneficio} className="acciones" style={{ alignItems: "center" }}>
              <input type="hidden" name="id" value={b.id} />
              <span className="chico fuerte">Espera tu aprobación</span>
              <button className="boton chico-b" name="aprobar" value="1">Aprobar y publicar</button>
              <button className="boton secundario chico-b" name="aprobar" value="0">Rechazar</button>
            </form>
          )}
          {b.estado === "pendiente" && !admin && <p className="chico fuerte">Esperando la aprobación de Club +. Todavía no se ve.</p>}
          {b.estado === "rechazado" && <p className="chico">No publicado: Club + no lo aprobó.</p>}
          {b.estado === "aprobado" && (
            <form action={accionActivarBeneficio} className="acciones" style={{ alignItems: "center" }}>
              <input type="hidden" name="id" value={b.id} />
              <input type="hidden" name="activo" value={b.activo ? "0" : "1"} />
              <span className="chico">{b.vencido ? "Vencido" : b.activo ? "Publicado" : "En pausa"}</span>
              <button className="boton secundario chico-b">{b.activo ? "Pausar" : "Publicar"}</button>
            </form>
          )}
        </div>
      ))}
    </>
  );
}

/** Campos comunes al formulario del club y al del equipo de Club +. */
export function CamposBeneficio() {
  return (
    <>
      <label className="campo">
        El beneficio, en una frase
        <input type="text" name="titulo" required maxLength={80} placeholder="10% de descuento en efectivo" />
      </label>
      <label className="campo">
        Condiciones
        <textarea name="detalle" maxLength={300} rows={3} placeholder="Días, lugar, límites. Lo que la persona tiene que saber." />
      </label>
      <label className="campo">
        Para quién
        <select name="nivel" defaultValue="1">
          {NIVELES_SOCIO.map((n) => (
            <option key={n.nivel} value={n.nivel}>
              {n.nivel === 1 ? "Todos los socios" : `${n.nombre} en adelante (${n.desde} proyectos o más)`}
            </option>
          ))}
        </select>
      </label>
      <label className="campo">
        Vence
        <input type="date" name="vence" />
        <span className="ayuda">Dejalo vacío si no tiene fecha.</span>
      </label>
    </>
  );
}
