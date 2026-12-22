import Link from "next/link";
import { adminVaciarParaLanzar } from "@/app/acciones-control";
import { ESTADOS_PROYECTO, MODO_DEMO } from "@/lib/config";
import { estadoLanzamiento } from "@/lib/lanzamiento";
import { repartoActivo } from "@/lib/mercadopago";
import { exigirAdmin } from "@/lib/sesion";
import { Formulario } from "@/components/formularios";

export const metadata = { title: "Lanzamiento" };

const Marca = ({ listo }: { listo: boolean }) => (
  <b className={listo ? "azul" : undefined} style={{ whiteSpace: "nowrap" }}>{listo ? "Listo" : "Falta"}</b>
);

export default async function Lanzamiento({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const [yo, e, { ok }] = await Promise.all([exigirAdmin(), estadoLanzamiento(), searchParams]);
  const reparto = repartoActivo();
  const claveCargada = (process.env.LANZAMIENTO_CLAVE ?? "").length >= 12;
  return (
    <>
      {ok && <p className="nota fuerte">Listo: se borraron los datos de ejemplo y quedó creado tu usuario. Ya estás adentro con él.</p>}
      <section className="columna">
        <h1 className="titulo">Lanzamiento<span className="punto">.</span></h1>
        <p className="parrafo">
          Lo que tiene que estar hecho para recibir el primer proyecto con plata de verdad.{" "}
          {e.faltan === 0 ? "El sitio está listo." : `Falta${e.faltan === 1 ? "" : "n"} ${e.faltan} paso${e.faltan === 1 ? "" : "s"} del sitio.`}
        </p>
        <div style={{ borderTop: "2px solid var(--marino)" }}>
          {e.sitio.map((p) => (
            <div key={p.titulo} className="fila" style={{ alignItems: "flex-start", gap: 16 }}>
              <span>
                <b style={{ fontWeight: 600 }}>{p.titulo}</b>
                <span className="chico" style={{ display: "block", marginTop: 2, overflowWrap: "anywhere" }}>{p.detalle}</span>
              </span>
              <Marca listo={p.listo} />
            </div>
          ))}
        </div>
        <p className="chico">
          Lo que dice &quot;Falta&quot; y nombra una variable se carga en Vercel (Settings, Environment Variables) y pide volver a desplegar.
        </p>
      </section>

      <section className="columna">
        <h2 className="titulo">La primera entidad<span className="punto">.</span></h2>
        {e.hayEjemplos ? (
          <p className="parrafo">Primero borrá los datos de ejemplo. Después cargás acá la entidad real y seguís su avance.</p>
        ) : e.entidades.length === 0 ? (
          <p className="parrafo">
            Todavía no hay ninguna entidad. <Link className="enlace" href="/admin/clubes">Cargala en Clubes</Link> e invitá a su
            responsable: le llega un correo para elegir su clave.
          </p>
        ) : (
          <div className="desplaza">
            <table className="tabla">
              <thead>
                <tr><th>Entidad</th><th>Usuario activo</th><th>Alias y CUIT</th><th>Acuerdo firmado</th><th>Mercado Pago</th><th>Proyecto</th></tr>
              </thead>
              <tbody>
                {e.entidades.map((c) => (
                  <tr key={c.id}>
                    <td><Link className="enlace" href={`/admin/clubes/${c.id}`}>{c.nombre}</Link></td>
                    <td><Marca listo={c.usuario} /></td>
                    <td><Marca listo={c.cuenta} /></td>
                    <td><Marca listo={c.acuerdo} /></td>
                    <td>{reparto ? <Marca listo={c.mercadoPago} /> : <span className="gris">Sin habilitar</span>}</td>
                    <td>{c.proyecto ? ESTADOS_PROYECTO[c.proyecto] ?? c.proyecto : <span className="gris">Sin cargar</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="chico">
          Mercado Pago lo conecta la propia entidad desde su panel, en Tu perfil. Sin eso, su proyecto recibe solo transferencias.
        </p>
      </section>

      {(MODO_DEMO || e.hayEjemplos) && (
        <section className="columna">
          <h2 className="titulo">Borrar los datos de ejemplo<span className="punto">.</span></h2>
          <p className="parrafo">
            Borra <b className="fuerte">todo</b> lo que hay hoy en el sitio: clubes, proyectos, aportes, correos y usuarios, incluidos
            los inventados de la demo y cualquier cosa de prueba que hayas cargado. Deja el sitio vacío y crea tu usuario
            del equipo, con el que seguís entrando. No se puede deshacer.
          </p>
          {!claveCargada && (
            <p className="nota">
              <b className="fuerte">Todavía no se puede usar.</b> Mientras el sitio está en demo cualquiera entra a este panel, así
              que este paso pide una clave que solo vos conocés: cargá LANZAMIENTO_CLAVE en Vercel (12 caracteres o más,
              la que quieras), volvé a desplegar y escribila acá. Después de usarla la podés borrar.
            </p>
          )}
          <Formulario accion={adminVaciarParaLanzar} enviar="Borrar todo y crear mi usuario" secundario>
            <div className="dos">
              <label className="campo">Tu nombre<input type="text" name="nombre" required maxLength={80} defaultValue={yo.email.endsWith("@clubmas.demo") ? "" : yo.nombre} /></label>
              <label className="campo">Tu correo<input type="email" name="email" required maxLength={120} autoComplete="username" /></label>
            </div>
            <div className="dos">
              <label className="campo">Clave nueva (10 caracteres o más)<input type="password" name="clave" required minLength={10} maxLength={100} autoComplete="new-password" /></label>
              <label className="campo">Repetí la clave<input type="password" name="clave2" required minLength={10} maxLength={100} autoComplete="new-password" /></label>
            </div>
            <label className="campo">
              Clave de lanzamiento (la que cargaste en Vercel como LANZAMIENTO_CLAVE)
              <input type="password" name="clave_lanzamiento" required autoComplete="off" />
            </label>
            <label className="campo">
              Para confirmar, escribí BORRAR TODO
              <input type="text" name="confirmar" required autoComplete="off" />
            </label>
          </Formulario>
        </section>
      )}
    </>
  );
}
