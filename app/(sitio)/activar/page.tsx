import Link from "next/link";
import { accionActivar } from "@/app/acciones";
import { activacionValida, recuperacionValida } from "@/lib/invitaciones";
import { claveActual } from "@/lib/control";
import { Formulario } from "@/components/formularios";

export const metadata = { title: "Elegí tu clave", robots: { index: false } };

export default async function Activar({ searchParams }: { searchParams: Promise<{ m?: string; v?: string; f?: string; r?: string }> }) {
  const { m = "", v = "", f = "", r = "" } = await searchParams;
  const actual = r && /^\d+$/.test(m) ? await claveActual(Number(m)) : null;
  const valido = r ? Boolean(actual && recuperacionValida(m, v, f, actual.clave_hash)) : activacionValida(m, v, f);
  return (
    <div className="angosta columna cuerpo entra">
      <div>
        <h1 className="titulo">Elegí tu clave<span className="punto">.</span></h1>
        <p className="parrafo" style={{ marginTop: 6 }}>
          {valido
            ? "Con esta clave y tu correo vas a entrar al panel."
            : r
              ? "Este enlace venció o ya se usó. Pedí uno nuevo desde Olvidé mi clave."
              : "Este enlace venció o no es válido. Pedile uno nuevo al equipo de Club +."}
        </p>
      </div>
      {valido ? (
        <Formulario accion={accionActivar} enviar="Guardar y entrar">
          <input type="hidden" name="m" value={m} />
          <input type="hidden" name="v" value={v} />
          <input type="hidden" name="f" value={f} />
          <input type="hidden" name="r" value={r} />
          <label className="campo">
            Clave nueva
            <input type="password" name="clave" autoComplete="new-password" required minLength={8} />
            <span className="ayuda">Al menos 8 caracteres.</span>
          </label>
          <label className="campo">
            Repetila
            <input type="password" name="clave2" autoComplete="new-password" required minLength={8} />
          </label>
        </Formulario>
      ) : (
        <Link href="/ingresar" className="boton secundario ancho">Ir a Ingresar</Link>
      )}
    </div>
  );
}
