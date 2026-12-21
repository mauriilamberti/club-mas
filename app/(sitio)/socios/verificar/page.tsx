import { anotarIntento, frenado, visitante } from "@/lib/frenos";
import { verificarCredencial } from "@/lib/socios";
import { Mases } from "@/components/socios";

export const metadata = { title: "Verificar una credencial", robots: { index: false } };

type Props = { searchParams: Promise<{ n?: string; c?: string }> };

/** Para el club o el comercio: comprueba que la credencial que le muestran es real y de hoy. */
export default async function Verificar({ searchParams }: Props) {
  const { n = "", c = "" } = await searchParams;
  const probado = Boolean(n && c);
  // Tope de intentos fallidos por visitante: el código es corto y no se tiene que poder adivinar probando.
  const quien = await visitante();
  const frenadoPorIntentos = probado && (await frenado("credencial", quien, 10, 15));
  const socio = probado && !frenadoPorIntentos ? await verificarCredencial(n, c) : null;
  if (probado && !frenadoPorIntentos && !socio) await anotarIntento("credencial", quien);

  return (
    <div className="angosta columna cuerpo entra" style={{ gap: 24 }}>
      <div>
        <h1 className="titulo">Verificar una credencial<span className="punto">.</span></h1>
        <p className="parrafo" style={{ marginTop: 6 }}>
          Si das un beneficio de Club + Socios, pedile a la persona el número de socio y el código de hoy que aparecen
          en su credencial.
        </p>
      </div>

      {probado && socio && (
        <div className="bloque azul-b">
          <p className="chico fuerte">Credencial válida hoy</p>
          <p className="subtitulo">{socio.nombre}</p>
          <p className="parrafo" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {socio.nivel.nombre} <Mases nivel={socio.nivel.nivel} />
          </p>
          <p className="chico">Socio N.º {String(socio.id).padStart(5, "0")}. Pedile el DNI si querés confirmar el nombre.</p>
        </div>
      )}
      {frenadoPorIntentos && (
        <p className="error" role="alert">Hubo demasiados intentos seguidos. Esperá 15 minutos y probá de nuevo.</p>
      )}
      {probado && !socio && !frenadoPorIntentos && (
        <p className="error" role="alert">
          No coincide. Revisá el número y el código: el código cambia todos los días y tiene que ser el de hoy.
        </p>
      )}

      <form className="columna" style={{ gap: 14 }}>
        <label className="campo">Número de socio<input type="text" name="n" inputMode="numeric" maxLength={8} required defaultValue={n} /></label>
        <label className="campo">Código de hoy<input type="text" name="c" maxLength={6} required autoCapitalize="characters" autoComplete="off" /></label>
        <button className="boton">Verificar</button>
      </form>
    </div>
  );
}
