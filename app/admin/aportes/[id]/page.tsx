import Link from "next/link";
import { notFound } from "next/navigation";
import { adminAnularAporte, adminCorregirAporte, adminResolverTransferencia } from "@/app/acciones-control";
import { ESTADOS_APORTE, aportePorId, nombreMedio } from "@/lib/datos";
import { fechaLarga, pesos } from "@/lib/formato";
import { Formulario } from "@/components/formularios";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> };

export default async function AporteAdmin({ params, searchParams }: Props) {
  const a = await aportePorId((await params).id);
  if (!a) notFound();
  const { ok } = await searchParams;
  return (
    <>
      {ok && <p className="nota fuerte">Listo: el cambio quedó guardado y anotado en el historial.</p>}
      <section className="columna">
        <div>
          <p className="chico"><Link href="/admin/aportes" className="enlace">Aportes</Link> · código {a.id.slice(0, 8)}</p>
          <h1 className="titulo" style={{ marginTop: 6 }}>{a.nombre} {a.apellido}<span className="punto">.</span></h1>
        </div>
        <div style={{ borderTop: "2px solid var(--marino)" }}>
          <div className="fila"><span className="gris">Monto</span><b>{pesos(a.monto)}</b></div>
          <div className="fila"><span className="gris">Estado</span><b className={a.estado === "pendiente" ? "azul" : undefined}>{ESTADOS_APORTE[a.estado]}</b></div>
          {a.motivo && <div className="fila"><span className="gris">Motivo</span><span>{a.motivo}</span></div>}
          <div className="fila"><span className="gris">Proyecto</span><span><Link href={`/proyectos/${a.proyectoSlug}`} className="enlace">{a.proyectoTitulo}</Link> · {a.clubNombre}</span></div>
          <div className="fila"><span className="gris">Medio</span><span>{nombreMedio(a.medio)}{a.cargadoPor ? ` · lo cargó ${a.cargadoPor}` : ""}</span></div>
          <div className="fila"><span className="gris">Fecha</span><span>{fechaLarga(a.creadoEl)}</span></div>
          <div className="fila"><span className="gris">DNI y correo</span><span>{[a.dni, a.email].filter(Boolean).join(" · ") || "Sin cargar"}</span></div>
          <div className="fila"><span className="gris">En el muro</span><span>{a.anonimo ? "No figura (anónimo)" : "Figura con su nombre"}</span></div>
          {a.resueltoPor && <div className="fila"><span className="gris">Lo resolvió</span><span>{a.resueltoPor}</span></div>}
          <div className="fila">
            <span className="gris">Comprobante</span>
            {a.comprobanteId ? <a className="enlace" href={`/api/archivos/${a.comprobanteId}`} target="_blank">Ver comprobante</a> : <span>Sin comprobante</span>}
          </div>
        </div>
      </section>

      {a.estado === "pendiente" && (
        <section className="columna">
          <h2 className="titulo">Resolver la transferencia<span className="punto">.</span></h2>
          <p className="parrafo">Lo normal es que la confirme el club, que es quien ve su cuenta. Usalo si el club te lo pide o no responde.</p>
          <Formulario accion={adminResolverTransferencia} enviar="Confirmar: la plata llegó">
            <input type="hidden" name="id" value={a.id} />
            <input type="hidden" name="decision" value="confirmar" />
          </Formulario>
          <Formulario accion={adminResolverTransferencia} enviar="Rechazar: no llegó" secundario>
            <input type="hidden" name="id" value={a.id} />
            <input type="hidden" name="decision" value="rechazar" />
            <label className="campo">Motivo del rechazo<input type="text" name="motivo" maxLength={200} required /><span className="ayuda">Se le manda por correo a la persona.</span></label>
          </Formulario>
        </section>
      )}

      {a.estado === "confirmado" && (
        <section className="columna">
          <h2 className="titulo">Anular<span className="punto">.</span></h2>
          <p className="parrafo">
            Para un aporte confirmado por error, duplicado o devuelto. Deja de contar en la barra y en la comisión. No
            mueve plata: si hay que devolverla, eso se hace aparte.
          </p>
          <Formulario accion={adminAnularAporte} enviar="Anular este aporte" secundario>
            <input type="hidden" name="id" value={a.id} />
            <label className="campo">Motivo<input type="text" name="motivo" maxLength={200} required placeholder="La transferencia nunca entró a la cuenta del club." /></label>
          </Formulario>
        </section>
      )}

      <section className="columna">
        <h2 className="titulo">Corregir datos<span className="punto">.</span></h2>
        <p className="parrafo">Para un nombre mal escrito o alguien que pide no figurar. El monto no se puede cambiar.</p>
        <Formulario accion={adminCorregirAporte} enviar="Guardar" secundario>
          <input type="hidden" name="id" value={a.id} />
          <div className="dos">
            <label className="campo">Nombre<input type="text" name="nombre" required maxLength={60} defaultValue={a.nombre} /></label>
            <label className="campo">Apellido<input type="text" name="apellido" maxLength={60} defaultValue={a.apellido} /></label>
          </div>
          <label className="casilla"><input type="checkbox" name="anonimo" defaultChecked={a.anonimo} /> No mostrar el nombre en el muro</label>
        </Formulario>
      </section>
    </>
  );
}
