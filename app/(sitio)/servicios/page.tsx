import Link from "next/link";
import { enviarConsultaServicio } from "@/app/acciones";
import { Formulario } from "@/components/formularios";
import { NECESIDADES, TIPOS_CONSULTA } from "@/lib/servicios";

export const metadata = {
  title: "Club + Servicios",
  description: "Acompañamos a clubes y entidades deportivas a poner al día sus papeles y ordenar sus cuentas.",
};

const servicios = [
  ["Vemos dónde está parado el club", "Revisamos juntos qué papeles tiene la entidad y cuáles faltan: personería jurídica, autoridades, actas, balances, CUIT y cuenta bancaria. Te queda una lista clara de lo que hay que hacer y en qué orden."],
  ["Lo ponemos al día", "Te acompañamos en los trámites para regularizar la entidad, con contadores y abogados que conocen cómo funciona un club. Vos seguís el avance paso a paso."],
  ["Ordenamos las cuentas", "Dejamos armada una forma simple de registrar lo que entra y lo que sale, para que la comisión pueda rendir cuentas a los socios sin depender de una sola persona."],
];

export default async function Servicios({ searchParams }: { searchParams: Promise<{ enviada?: string }> }) {
  const enviada = (await searchParams).enviada;
  return (
    <div className="media columna cuerpo entra" style={{ gap: 28 }}>
      <div>
        <p className="rotulo">Club + Servicios</p>
        <h1 className="frase frase-l" style={{ marginTop: 6 }}>Ponemos al día a tu club<span className="punto">.</span></h1>
        <p className="parrafo" style={{ marginTop: 12 }}>
          Muchos clubes hacen un trabajo enorme con los papeles atrasados: autoridades vencidas, balances sin presentar, la
          cuenta a nombre de un dirigente. Club + Servicios es un acompañamiento aparte, y opcional, para ordenar eso.
        </p>
      </div>

      {servicios.map(([titulo, texto], i) => (
        <div key={titulo} className="bloque" style={{ paddingTop: 14, gap: 4 }}>
          <div className="numero-paso">{i + 1}</div>
          <h2 style={{ fontSize: 20, fontWeight: 600, marginTop: 6 }}>{titulo}</h2>
          <p className="parrafo">{texto}</p>
        </div>
      ))}

      <div className="bloque azul-b" style={{ gap: 8 }}>
        <h2 className="subtitulo">Por qué importa ahora</h2>
        <p className="parrafo">
          Un club con los papeles al día puede abrir una cuenta a su nombre, firmar convenios, recibir aportes de empresas con
          factura y presentarse a programas públicos.
        </p>
        <p className="parrafo">
          En Jujuy, la Legislatura sancionó en noviembre de 2026 la Ley 6528 de Patrocinio y Tutoría del Deporte. Por lo que se
          conoce hasta ahora, prevé un registro de entidades y pide que estén regularizadas. Todavía falta conocer su
          reglamentación, así que no sabemos qué va a exigir ni qué beneficios va a dar en la práctica. Cuando se publique, lo
          contamos acá.
        </p>
      </div>

      <div className="bloque" style={{ gap: 6 }}>
        <h2 className="subtitulo">Para que quede claro</h2>
        <p className="parrafo">No hace falta contratar este servicio para publicar un proyecto en Club +.</p>
        <p className="parrafo">El alcance y el costo se acuerdan con cada entidad antes de empezar. No se cobra nada por consultar.</p>
        <p className="parrafo">
          Esta página es informativa y no es asesoramiento legal ni contable. No podemos garantizar el resultado de un trámite
          ni el acceso a un beneficio, porque eso lo decide cada organismo.
        </p>
      </div>

      <section id="consulta" className="columna" style={{ gap: 14, scrollMarginTop: 80 }}>
        <h2 className="titulo">Contanos de tu club<span className="punto">.</span></h2>
        {enviada ? (
          <p className="nota fuerte">Recibimos tu consulta. Te escribimos al correo que dejaste para coordinar una charla.</p>
        ) : (
          <Formulario accion={enviarConsultaServicio} enviar="Quiero que me contacten">
            <label className="campo">Club o entidad<input type="text" name="entidad" required maxLength={100} /></label>
            <div className="dos">
              <label className="campo">
                Qué es
                <select name="tipo" defaultValue="club">
                  {Object.entries(TIPOS_CONSULTA).map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
                </select>
              </label>
              <label className="campo">Ciudad<input type="text" name="ciudad" maxLength={60} /></label>
            </div>
            <fieldset className="grupo-casillas">
              <legend>Qué creés que necesita (podés marcar varias)</legend>
              {Object.entries(NECESIDADES).map(([clave, nombre]) => (
                <label key={clave} className="casilla"><input type="checkbox" name="necesita" value={clave} /> {nombre}</label>
              ))}
            </fieldset>
            <label className="campo">
              Contanos un poco más (opcional)
              <textarea name="mensaje" rows={3} maxLength={800} placeholder="Desde cuándo están sin autoridades, qué les pidieron y no pudieron presentar, etc." />
            </label>
            <label className="campo">Tu nombre y cargo<input type="text" name="contacto" required maxLength={80} placeholder="Rosa Vilte, presidenta" /></label>
            <div className="dos">
              <label className="campo">Correo electrónico<input type="email" name="email" required maxLength={120} /></label>
              <label className="campo">Teléfono (opcional)<input type="tel" name="telefono" maxLength={30} /></label>
            </div>
            <p className="chico">
              Usamos estos datos solo para responderte. Más en <Link href="/privacidad" className="enlace">Privacidad</Link>.
            </p>
          </Formulario>
        )}
      </section>
    </div>
  );
}
