import { desconectarMercadoPago } from "@/app/acciones";
import { COMISION } from "@/lib/config";
import { fechaLarga } from "@/lib/formato";
import { estadoCuenta, repartoActivo } from "@/lib/mercadopago";

const AVISOS: Record<string, string> = {
  conectada: "Listo: la cuenta de Mercado Pago quedó conectada. Los aportes con Mercado Pago entran directo ahí.",
  cancelada: "No se conectó ninguna cuenta. Podés intentarlo de nuevo cuando quieras.",
  error: "No pudimos conectar la cuenta. Probá de nuevo y, si sigue fallando, escribinos.",
  desconectada: "La cuenta quedó desconectada. Hasta que conectes otra, los proyectos reciben solo transferencias.",
  "no-disponible": "Todavía no se puede conectar Mercado Pago. Te avisamos cuando esté habilitado.",
};

/** En el panel de la entidad: conectar la cuenta de Mercado Pago donde recibe los aportes. */
export async function CuentaMercadoPago({ clubId, aviso }: { clubId: number; aviso?: string }) {
  if (!repartoActivo()) return null;
  const cuenta = await estadoCuenta(clubId);
  const porcentaje = Math.round(COMISION * 100);
  return (
    <section className="bloque" id="mercadopago">
      <h2 className="subtitulo">Mercado Pago</h2>
      {aviso && AVISOS[aviso] && <p className="nota fuerte">{AVISOS[aviso]}</p>}
      {cuenta.conectada ? (
        <>
          <div>
            <div className="fila"><span className="gris">Estado</span><b className="azul">Conectada</b></div>
            <div className="fila"><span className="gris">Cuenta de Mercado Pago</span><b className="fuerte">N.º {cuenta.usuarioId}</b></div>
            {cuenta.conectadoEl && <div className="fila"><span className="gris">Desde</span><span>{fechaLarga(cuenta.conectadoEl)}</span></div>}
          </div>
          {!cuenta.legible && (
            <p className="nota">
              <b className="fuerte">Hay que volver a conectarla.</b> El permiso dejó de servir y, mientras tanto, los proyectos reciben solo transferencias.
            </p>
          )}
          <p className="chico">
            Cada aporte con Mercado Pago entra a esta cuenta. En el mismo pago Mercado Pago separa el {porcentaje}% de Club + y
            descuenta su propio costo por cobrar. Club + no puede retirar ni mover plata de la cuenta.
          </p>
          <div className="acciones">
            {!cuenta.legible && <a className="boton chico-b" href="/api/mp/conectar">Volver a conectar</a>}
            <form action={desconectarMercadoPago}>
              <button className="boton-texto">Desconectar la cuenta</button>
            </form>
          </div>
        </>
      ) : (
        <>
          <p className="parrafo">
            Conectá la cuenta de Mercado Pago de la entidad para recibir aportes con tarjeta, débito o dinero en cuenta. La
            plata entra directo a esa cuenta; en el mismo pago Mercado Pago separa el {porcentaje}% de Club +. Mientras no
            haya una cuenta conectada, los proyectos reciben solo transferencias.
          </p>
          <p className="chico">
            Tiene que ser la cuenta a nombre de la entidad (o de su titular, si es un deportista). Te va a pedir que
            entres a Mercado Pago y aceptes el permiso.
          </p>
          <div className="acciones">
            <a className="boton" href="/api/mp/conectar">Conectar Mercado Pago</a>
          </div>
        </>
      )}
    </section>
  );
}
