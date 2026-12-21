import Link from "next/link";
import { redirect } from "next/navigation";
import { accionIngresar, ingresarDemo } from "@/app/acciones";
import { CLAVE_DEMO, MODO_DEMO } from "@/lib/config";
import { miembroActual } from "@/lib/sesion";
import { Formulario } from "@/components/formularios";

export const metadata = {
  title: "Ingresar",
  description: "Acceso al panel para clubes, deportistas y el equipo de Club +.",
};

const accesos = [
  ["gorriti@clubmas.demo", "Entrar como Club Gorriti", "Panel del club: aportes, transferencias por confirmar, rendición y compartir."],
  ["lapachos@clubmas.demo", "Entrar como Los Lapachos", "Un club que ya rindió su primera etapa."],
  ["deportista@clubmas.demo", "Entrar como deportista", "Una ciclista independiente que junta para viajar a un campeonato."],
  ["equipo@clubmas.demo", "Entrar como equipo de Club +", "Revisión de proyectos y rendiciones, comisiones y correos."],
];

export default async function Ingresar() {
  const m = await miembroActual();
  if (m) redirect(m.rol === "admin" ? "/admin" : "/panel");

  return (
    <div className="angosta columna cuerpo entra">
      <div>
        <h1 className="titulo">Ingresar<span className="punto">.</span></h1>
        <p className="parrafo" style={{ marginTop: 6 }}>
          Para clubes y equipo de Club +. Para aportar no hace falta cuenta.
        </p>
      </div>
      <Formulario accion={accionIngresar} enviar="Ingresar">
        <label className="campo">
          Correo electrónico
          <input type="email" name="email" autoComplete="username" required />
        </label>
        <label className="campo">
          Clave
          <input type="password" name="clave" autoComplete="current-password" required />
        </label>
      </Formulario>
      <p className="chico" style={{ textAlign: "center" }}><Link href="/recuperar" className="enlace">Olvidé mi clave</Link></p>

      {MODO_DEMO && (
        <div className="bloque azul-b">
          <h2 className="rotulo">Accesos de la demo</h2>
          {accesos.map(([email, etiqueta, ayuda]) => (
            <form key={email} action={ingresarDemo}>
              <input type="hidden" name="email" value={email} />
              <button type="submit" className="boton secundario ancho">{etiqueta}</button>
              <p className="chico" style={{ marginTop: 4 }}>{ayuda}</p>
            </form>
          ))}
          <p className="chico">
            También podés escribir el correo de arriba con la clave <b className="fuerte">{CLAVE_DEMO}</b>.
          </p>
        </div>
      )}
      <p className="chico">
        ¿Tu club tiene los papeles atrasados? Mirá <Link href="/servicios" className="enlace">Club + Servicios</Link>.
      </p>
    </div>
  );
}
