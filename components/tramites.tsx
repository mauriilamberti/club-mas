import Link from "next/link";
import { adminQuitarAcuerdo, adminResolverAlias, adminSubirAcuerdo, pedirAlias, subirCotizacion } from "@/app/acciones-tramites";
import { Formulario } from "@/components/formularios";
import { fechaLarga, hace, pesos } from "@/lib/formato";
import type { Club, Etapa } from "@/lib/datos";
import type { CambioAlias } from "@/lib/tramites";

const ARCHIVOS = "application/pdf,image/png,image/jpeg,image/webp";

/** Cotización de cada etapa: la cargan la entidad o Club +. No se publica. */
export function Cotizaciones({ proyectoId, etapas }: { proyectoId: number; etapas: Etapa[] }) {
  return (
    <div className="bloque" id="cotizaciones">
      <h2 className="subtitulo">Cotizaciones</h2>
      <p className="parrafo">
        El presupuesto de cada etapa se respalda con una cotización del proveedor. La ve solo el equipo de Club + al revisar el proyecto: no se publica.
      </p>
      {etapas.map((e) => (
        <div key={e.id} style={{ borderTop: "1px solid var(--linea)", paddingTop: 14 }}>
          <div className="fila" style={{ borderBottom: 0, paddingTop: 0 }}>
            <span>
              Etapa {e.numero} · {e.titulo}
              <span className="chico" style={{ display: "block" }}>Presupuesto {pesos(e.presupuesto)}</span>
            </span>
            {e.cotizacionId ? (
              <a href={`/api/archivos/${e.cotizacionId}`} className="enlace" target="_blank" rel="noreferrer">Ver cotización</a>
            ) : (
              <span className="gris">Sin cotización</span>
            )}
          </div>
          {e.estado !== "rendida" && (
            <Formulario accion={subirCotizacion} enviar={e.cotizacionId ? "Reemplazar cotización" : "Subir cotización"} secundario>
              <input type="hidden" name="proyecto" value={proyectoId} />
              <input type="hidden" name="etapa" value={e.id} />
              <label className="campo">
                {e.cotizacionId ? "Cotización nueva" : "Cotización"}
                <input type="file" name="cotizacion" accept={ARCHIVOS} required />
                <span className="ayuda">PDF o foto, hasta 4 MB.</span>
              </label>
            </Formulario>
          )}
        </div>
      ))}
    </div>
  );
}

/** En el panel de la entidad: la cuenta donde recibe transferencias y el pedido de cambio. */
export function CuentaTransferencias({ club, pendiente, ultimo }: { club: Club; pendiente: CambioAlias | null; ultimo: CambioAlias | null }) {
  return (
    <section className="bloque" id="cuenta">
      <h2 className="subtitulo">Cuenta para transferencias</h2>
      <div>
        <div className="fila"><span className="gris">Alias</span><b className="fuerte">{club.alias || "Sin cargar"}</b></div>
        <div className="fila"><span className="gris">Titular</span><b className="fuerte">{club.titular || "Sin cargar"}</b></div>
        <div className="fila"><span className="gris">CUIT</span><b className="fuerte">{club.cuit || "Sin cargar"}</b></div>
      </div>
      {pendiente ? (
        <p className="nota">
          <b className="fuerte">Pedido en revisión.</b> Pidieron cambiar el alias a <b className="fuerte">{pendiente.alias}</b> {hace(pendiente.creado_el)}.
          Hasta que Club + lo apruebe, la gente sigue viendo la cuenta de arriba. Si mandás otro pedido, reemplaza a este.
        </p>
      ) : ultimo?.estado === "rechazado" ? (
        <p className="nota">
          El último pedido (alias {ultimo.alias}) no se aprobó{ultimo.respuesta ? `: ${ultimo.respuesta}` : "."}
        </p>
      ) : null}
      <details className="pregunta">
        <summary><span>Pedir un cambio de cuenta</span></summary>
        <p className="chico" style={{ margin: "4px 0 12px" }}>
          Por seguridad, la cuenta no cambia en el momento: Club + confirma el pedido con la entidad y recién ahí la actualiza.
        </p>
        <Formulario accion={pedirAlias} enviar="Pedir el cambio" secundario>
          <label className="campo">Alias nuevo<input type="text" name="alias" maxLength={40} required autoComplete="off" /></label>
          <div className="dos">
            <label className="campo">Titular de la cuenta<input type="text" name="titular" maxLength={100} required defaultValue={club.titular} /></label>
            <label className="campo">CUIT<input type="text" name="cuit" maxLength={13} defaultValue={club.cuit} /></label>
          </div>
          <label className="campo">
            Por qué cambia
            <input type="text" name="motivo" maxLength={300} required placeholder="Abrimos una cuenta nueva a nombre del club" />
          </label>
        </Formulario>
      </details>
    </section>
  );
}

/** En la ficha de la entidad, para Club +: aprobar o rechazar el cambio de cuenta. */
export function PedidoDeAlias({ cambio }: { cambio: CambioAlias }) {
  return (
    <section className="columna" id="alias">
      <div className="bloque azul-b">
        <h2 className="subtitulo">Pidieron cambiar la cuenta para transferencias</h2>
        <p className="chico">{cambio.pidio ?? "Un usuario de la entidad"} · {hace(cambio.creado_el)}</p>
        <div>
          <div className="fila"><span className="gris">Alias</span><span>{cambio.alias_actual || "Sin cargar"} → <b className="fuerte">{cambio.alias}</b></span></div>
          <div className="fila"><span className="gris">Titular</span><span>{cambio.titular_actual || "Sin cargar"} → <b className="fuerte">{cambio.titular}</b></span></div>
          <div className="fila"><span className="gris">CUIT</span><span>{cambio.cuit_actual || "Sin cargar"} → <b className="fuerte">{cambio.cuit || "Sin cargar"}</b></span></div>
          <div className="fila"><span className="gris">Motivo</span><span>{cambio.motivo}</span></div>
        </div>
        <p className="parrafo">
          Antes de aprobar, llamá a alguien de la entidad que conozcas y confirmá que el pedido es de ellos. Al aprobar, la gente empieza a transferir a la cuenta nueva.
        </p>
        <Formulario accion={adminResolverAlias} enviar="Guardar decisión">
          <input type="hidden" name="id" value={cambio.id} />
          <label className="campo">
            Decisión
            <select name="decision" defaultValue="">
              <option value="" disabled>Elegí</option>
              <option value="aprobar">Aprobar y cambiar la cuenta</option>
              <option value="rechazar">Rechazar</option>
            </select>
          </label>
          <label className="campo">
            Nota para la entidad
            <input type="text" name="respuesta" maxLength={300} placeholder="Obligatoria si lo rechazás" />
          </label>
        </Formulario>
      </div>
    </section>
  );
}

/** En la ficha de la entidad, para Club +: el acuerdo firmado. */
export function AcuerdoFirmado({ clubId, acuerdoId, fecha }: { clubId: number; acuerdoId: string | null; fecha: string | null }) {
  return (
    <section className="columna" id="acuerdo">
      <h2 className="titulo">Acuerdo firmado<span className="punto">.</span></h2>
      {acuerdoId ? (
        <div className="fila">
          <span>Firmado el {fechaLarga(fecha)}</span>
          <span style={{ display: "flex", gap: 16 }}>
            <Link href={`/api/archivos/${acuerdoId}`} className="enlace" target="_blank">Ver acuerdo</Link>
            <form action={adminQuitarAcuerdo}>
              <input type="hidden" name="club" value={clubId} />
              <button className="boton-texto">Quitar</button>
            </form>
          </span>
        </div>
      ) : (
        <p className="parrafo">Todavía no está cargado. Es el documento donde la entidad acepta las reglas de Club +: comisión, plazos y rendición.</p>
      )}
      <Formulario accion={adminSubirAcuerdo} enviar={acuerdoId ? "Reemplazar acuerdo" : "Cargar acuerdo"} secundario>
        <input type="hidden" name="club" value={clubId} />
        <div className="dos">
          <label className="campo">
            Acuerdo escaneado o en foto
            <input type="file" name="acuerdo" accept={ARCHIVOS} required />
            <span className="ayuda">PDF o imagen, hasta 4 MB. Lo ven el equipo de Club + y la entidad.</span>
          </label>
          <label className="campo">Fecha de la firma<input type="date" name="fecha" /></label>
        </div>
      </Formulario>
    </section>
  );
}
