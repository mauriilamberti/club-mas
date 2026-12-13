import Link from "next/link";
import { pedirAccesoSocio } from "@/app/acciones";
import { MODO_DEMO, NIVELES_SOCIO } from "@/lib/config";
import { beneficiosVigentes, socioActual } from "@/lib/socios";
import { Formulario } from "@/components/formularios";
import { Mases, TarjetaBeneficio } from "@/components/socios";

export const metadata = {
  title: "Club + Socios",
  description: "Si aportaste a un proyecto ya sos parte. Credencial digital y beneficios de los clubes y comercios que acompañan.",
};

export default async function Socios({ searchParams }: { searchParams: Promise<{ enviado?: string; vencido?: string }> }) {
  const [{ enviado, vencido }, socio, beneficios] = await Promise.all([searchParams, socioActual(), beneficiosVigentes()]);
  return (
    <div className="columna cuerpo entra" style={{ gap: 40 }}>
      <section className="socios-arriba">
        <div>
          <p className="etiqueta">Club + Socios</p>
          <h1 className="frase frase-l" style={{ marginTop: 8 }}>
            Si aportaste, <span className="azul">ya sos parte.</span>
          </h1>
          <p className="parrafo" style={{ marginTop: 12 }}>
            Toda persona que bancó un proyecto es socia de Club +. No hay cuota ni trámite: entrás con el correo con el
            que aportaste, tenés tu credencial en el celular y la mostrás para usar los beneficios que ofrecen los
            clubes y los comercios que acompañan.
          </p>
        </div>

        <div className="bloque">
          {socio ? (
            <>
              <p className="subtitulo">Hola, {socio.nombre.split(" ")[0]}.</p>
              <Link href="/socios/credencial" className="boton ancho">Ver mi credencial</Link>
            </>
          ) : enviado ? (
            <>
              <p className="subtitulo">Revisá tu correo.</p>
              <p className="parrafo">
                Si ese correo tiene algún aporte confirmado, te mandamos un enlace para entrar. Vale una hora. Si no
                aparece, mirá en correo no deseado.
              </p>
              <Link href="/socios" className="boton secundario ancho">Probar con otro correo</Link>
            </>
          ) : (
            <>
              <p className="subtitulo">Entrar a mi credencial</p>
              {vencido && <p className="error" role="alert">Ese enlace venció o no es válido. Pedí uno nuevo.</p>}
              <Formulario accion={pedirAccesoSocio} enviar="Mandame el enlace">
                <label className="campo">
                  El correo con el que aportaste
                  <input type="email" name="email" required maxLength={120} autoComplete="email" />
                  <span className="ayuda">Sin clave: te llega un enlace y entrás.</span>
                </label>
              </Formulario>
              {MODO_DEMO && (
                <p className="chico">
                  Demo: probá con <b>aportante1@ejemplo.demo</b>. En la demo se entra directo, sin esperar el correo.
                </p>
              )}
            </>
          )}
        </div>
      </section>

      <section className="columna">
        <h2 className="titulo">Cuanto más bancás, más sumás<span className="punto">.</span></h2>
        <div className="niveles">
          {NIVELES_SOCIO.map((n) => (
            <div key={n.nivel}>
              <Mases nivel={n.nivel} />
              <b>{n.nombre}</b>
              <span>{n.desde === 1 ? "Con tu primer aporte" : `Desde ${n.desde} proyectos bancados`}</span>
            </div>
          ))}
        </div>
        <p className="chico">Cuenta a cuántos proyectos distintos aportaste, no cuánta plata pusiste.</p>
      </section>

      <section className="columna">
        <h2 className="titulo">Beneficios de hoy<span className="punto">.</span></h2>
        {beneficios.length === 0 && <p className="parrafo">Todavía no hay beneficios cargados. Los primeros llegan pronto.</p>}
        <div className="beneficios">
          {beneficios.map((b) => <TarjetaBeneficio key={b.id} b={b} />)}
        </div>
        <p className="chico">
          Cada beneficio lo da el club o el comercio que figura, con sus condiciones. No hay sorteos ni premios en plata.
          ¿Tenés un comercio y querés sumar uno? Escribinos.
        </p>
      </section>

      {!socio && (
        <section className="bloque">
          <p className="subtitulo">¿Todavía no aportaste?</p>
          <p className="parrafo">Elegí un proyecto, aportá desde $1.000 y ya sos parte.</p>
          <Link href="/#proyectos" className="boton ancho">Ver los proyectos</Link>
        </section>
      )}
    </div>
  );
}
