import { adminActivarUsuario, adminInvitarEquipo } from "@/app/acciones-control";
import { equipo } from "@/lib/control";
import { enlaceActivacion } from "@/lib/invitaciones";
import { exigirAdmin } from "@/lib/sesion";
import { Copiar, Formulario } from "@/components/formularios";

export default async function Equipo({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const [yo, lista, { ok }] = await Promise.all([exigirAdmin(), equipo(), searchParams]);
  return (
    <>
      {ok && <p className="nota fuerte">Listo: la persona quedó invitada. Le mandamos un correo con el enlace para elegir su clave.</p>}
      <section className="columna">
        <h1 className="titulo">Equipo de Club +<span className="punto">.</span></h1>
        <p className="parrafo">Quienes entran a este panel. Todos pueden hacer lo mismo, y cada acción queda en el historial con su nombre.</p>
        <div style={{ borderTop: "2px solid var(--marino)" }}>
          {lista.map((u) => (
            <div key={u.id} className="fila">
              <span>
                <b style={{ fontWeight: 600 }}>{u.nombre}</b> <span className="gris">· {u.email}{u.id === yo.id ? " · vos" : ""}</span>
              </span>
              <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
                {!u.activo ? <span className="gris">Sin acceso</span> : u.conClave ? <span className="gris">Activo</span> : (
                  <Copiar texto={enlaceActivacion(u.id)} etiqueta="Copiar enlace de invitación" clase="boton-texto" />
                )}
                {u.id !== yo.id && (
                  <form action={adminActivarUsuario}>
                    <input type="hidden" name="id" value={u.id} />
                    <input type="hidden" name="volver" value="equipo" />
                    <input type="hidden" name="activo" value={u.activo ? "0" : "1"} />
                    <button className="boton-texto">{u.activo ? "Quitar acceso" : "Devolver acceso"}</button>
                  </form>
                )}
              </span>
            </div>
          ))}
        </div>
      </section>
      <section className="columna">
        <h2 className="titulo">Sumar a una persona<span className="punto">.</span></h2>
        <Formulario accion={adminInvitarEquipo} enviar="Invitar al equipo">
          <label className="campo">Nombre y apellido<input type="text" name="nombre" required maxLength={80} /></label>
          <label className="campo">Correo electrónico<input type="email" name="email" required maxLength={120} /></label>
        </Formulario>
      </section>
    </>
  );
}
