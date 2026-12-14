import Link from "next/link";
import { TIPOS_ENTIDAD } from "@/lib/config";
import { accionCrearClub, accionCrearLiga, accionInvitar } from "@/app/acciones";
import { adminActivarUsuario, adminReenviarInvitacion } from "@/app/acciones-control";
import { clubesAdmin, ligas, usuariosDeClubes } from "@/lib/datos";
import { enlaceActivacion } from "@/lib/invitaciones";
import { Copiar, Formulario } from "@/components/formularios";
import { Escudo } from "@/components/piezas";

const AVISOS: Record<string, string> = {
  liga: "Listo: la liga quedó creada.",
  club: "Listo: la entidad quedó creada. Ahora podés invitar a sus usuarios.",
  usuario: "Listo: el usuario quedó invitado. Le mandamos un correo con el enlace para elegir su clave.",
  reenviada: "Listo: le reenviamos la invitación por correo.",
};

export default async function Clubes({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const [clubes, listaLigas, usuarios] = await Promise.all([clubesAdmin(), ligas(), usuariosDeClubes()]);
  const aviso = AVISOS[(await searchParams).ok ?? ""];

  return (
    <>
      {aviso && <p className="nota fuerte">{aviso}</p>}

      <section className="columna">
        <h1 className="titulo">Clubes<span className="punto">.</span></h1>
        {clubes.map((c) => {
          const suyos = usuarios.filter((u) => u.clubId === c.id);
          return (
            <div key={c.id} className="bloque azul-b">
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <Escudo id={c.escudoId} nombre={c.nombre} />
                <div style={{ flex: 1 }}>
                  <p className="subtitulo"><Link href={`/clubes/${c.slug}`}>{c.nombre}</Link></p>
                  <p className="chico">{c.suspendido ? <b className="azul">Suspendida · </b> : null}{[c.liga ?? "Sin liga", c.ciudad].filter(Boolean).join(" · ")}</p>
                </div>
                <Link href={`/admin/clubes/${c.id}`} className="boton secundario chico-b">Ficha, escudo y fotos</Link>
              </div>
              <div>
                <div className="fila"><span className="gris">Proyectos</span><b>{c.proyectos}</b></div>
                <div className="fila">
                  <span className="gris">Mercado Pago</span>
                  <b className={c.mpUsuarioId ? "azul" : undefined}>{c.mpUsuarioId ? "Vinculado" : "Sin vincular"}</b>
                </div>
                <div className="fila"><span className="gris">Alias para transferencias</span><b>{c.alias || "Sin cargar"}</b></div>
              </div>
              <div>
                <p className="rotulo">Usuarios</p>
                {suyos.length === 0 && <p className="chico">Todavía no tiene usuarios.</p>}
                {suyos.map((u) => (
                  <div key={u.id} className="fila">
                    <span>{u.nombre} <span className="gris">· {u.email}</span></span>
                    <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      {u.quitado ? (
                        <span className="gris">Sin acceso</span>
                      ) : u.activo ? (
                        <span className="gris">Activo</span>
                      ) : (
                        <>
                          <Copiar texto={enlaceActivacion(u.id)} etiqueta="Copiar enlace de invitación" clase="boton-texto" />
                          <form action={adminReenviarInvitacion}>
                            <input type="hidden" name="id" value={u.id} />
                            <button className="boton-texto">Reenviar por correo</button>
                          </form>
                        </>
                      )}
                      <form action={adminActivarUsuario}>
                        <input type="hidden" name="id" value={u.id} />
                        <input type="hidden" name="activo" value={u.quitado ? "1" : "0"} />
                        <button className="boton-texto">{u.quitado ? "Devolver acceso" : "Quitar acceso"}</button>
                      </form>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        <p className="chico">
          El enlace de invitación vale 7 días y sirve una sola vez: la persona elige su clave y entra al panel de su club.
          Mercado Pago figura vinculado cuando el club conecta su cuenta; esa conexión todavía no está habilitada.
        </p>
      </section>

      <section className="columna">
        <h2 className="titulo">Invitar a un usuario<span className="punto">.</span></h2>
        <Formulario accion={accionInvitar} enviar="Invitar">
          <label className="campo">
            Entidad
            <select name="club" required defaultValue="">
              <option value="" disabled>Elegir</option>
              {clubes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </label>
          <label className="campo">Nombre y apellido<input type="text" name="nombre" required maxLength={80} /></label>
          <label className="campo">Correo electrónico<input type="email" name="email" required maxLength={120} /></label>
        </Formulario>
      </section>

      <section className="columna">
        <h2 className="titulo">Sumar una entidad<span className="punto">.</span></h2>
        <Formulario accion={accionCrearClub} enviar="Crear entidad">
          <div className="dos">
            <label className="campo">
              Qué es
              <select name="tipo" defaultValue="club">
                {Object.entries(TIPOS_ENTIDAD).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
              </select>
            </label>
            <label className="campo">
              Disciplina (deportistas)
              <input type="text" name="disciplina" maxLength={60} placeholder="Ciclismo de montaña, pádel, atletismo" />
            </label>
          </div>
          <label className="campo">
            Nombre
            <input type="text" name="nombre" required maxLength={80} placeholder="Club Atlético... o nombre y apellido" />
            <span className="ayuda">Para una pareja, los dos nombres: Ana Pérez y Luz Gómez.</span>
          </label>
          <label className="campo">
            Liga
            <select name="liga" defaultValue="">
              <option value="">Sin liga</option>
              {listaLigas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
            </select>
          </label>
          <label className="campo">Barrio<input type="text" name="barrio" maxLength={60} /></label>
          <label className="campo">Ciudad<input type="text" name="ciudad" maxLength={60} placeholder="San Salvador de Jujuy" /></label>
        </Formulario>
        <p className="chico">Un deportista independiente no necesita liga. Antes de publicarle un proyecto hay que verificar su identidad y cargar quién lo avala, desde su ficha. El escudo y las fotos los podés subir vos desde Ficha, escudo y fotos, o el club desde su panel. La historia y el alias los carga el club.</p>
      </section>

      <section className="columna">
        <h2 className="titulo">Sumar una liga<span className="punto">.</span></h2>
        <p className="parrafo">Hoy: {listaLigas.map((l) => l.nombre).join(", ") || "ninguna"}.</p>
        <Formulario accion={accionCrearLiga} enviar="Crear liga" secundario>
          <label className="campo">Nombre<input type="text" name="nombre" required maxLength={80} /></label>
          <label className="campo">Descripción corta<input type="text" name="descripcion" maxLength={300} /></label>
        </Formulario>
      </section>
    </>
  );
}
