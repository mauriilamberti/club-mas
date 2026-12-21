import Link from "next/link";
import { CORREO_CONTACTO } from "@/lib/config";

export const metadata = {
  title: "Términos y condiciones",
  description: "Las reglas de Club + para quienes aportan y para los clubes y deportistas que publican proyectos.",
};

const secciones: [string, string[]][] = [
  ["Qué es Club +", [
    "Club + es un sitio que permite a clubes y entidades deportivas publicar proyectos concretos y recibir aportes de personas y empresas para llevarlos adelante.",
    "Club + no recibe, no guarda ni administra la plata de los aportes. Cada aporte va a la cuenta del club dueño del proyecto. Club + tampoco es una entidad financiera ni ofrece inversiones: quien aporta no recibe ganancias ni participación alguna.",
  ]],
  ["Los aportes", [
    "Los aportes son voluntarios y se hacen para un proyecto y una etapa determinados. Se pueden hacer con Mercado Pago o por transferencia a la cuenta del club.",
    "Un aporte por transferencia queda pendiente hasta que el club confirma que recibió la plata. Recién ahí suma al avance del proyecto.",
    "Quien aporta recibe una constancia por correo. Por ahora los aportes no dan recompensas ni certificado para deducir impuestos.",
    "Los aportes no tienen devolución. La única excepción es un error en el pago (monto equivocado o cobro duplicado) avisado dentro de las 48 horas de hecho el aporte: en ese caso el club devuelve la plata y el aporte se anula.",
  ]],
  ["Etapas, plazos y metas", [
    "Cada proyecto se divide en etapas. Cada etapa tiene una meta y un plazo de 30 días desde que se abre.",
    "Si una etapa llega a su meta, el club hace la compra y la rinde. Si el plazo vence sin llegar a la meta, el club compra lo que alcance con lo recaudado y lo rinde igual. En ningún caso hay devolución de aportes.",
    "El plazo de una etapa se puede extender una sola vez, hasta 15 días, y solo si ya lleva al menos el 70% de la meta.",
    "Cuando una etapa llega a su meta, el proyecto sigue recibiendo aportes: lo que entra después suma a la etapa siguiente. Si era la última etapa, deja de recibir.",
    "El club tiene 30 días para rendir una etapa desde que cierra. Si no lo hace, la página del proyecto lo muestra y el proyecto no avanza.",
    "Si Club + cancela un proyecto, el club rinde lo que compró con lo recaudado hasta ese momento.",
    "Si sobra plata de una etapa, pasa a la siguiente del mismo proyecto. Si sobra en la última, queda en el club, que declara en la rendición en qué la va a usar.",
  ]],
  ["Deportistas independientes", [
    "Además de clubes, pueden publicar proyectos deportistas que compiten por su cuenta, solos o en pareja. Club + verifica su identidad y exige el aval de una federación, asociación, club o escuela antes de publicar.",
    "Si el deportista es menor de edad, el proyecto lo lleva su madre, padre o tutor, y la cuenta donde entra la plata está a su nombre.",
    "El proyecto de un deportista es para una competencia concreta. Si la competencia no se hace o el deportista no viaja, lo recaudado pasa a su próxima competencia, se informa en la página del proyecto y se avisa a quienes aportaron. Se rinde igual.",
    "Todo lo que estos términos dicen del club vale también para el deportista independiente.",
  ]],
  ["Obligaciones del club", [
    "El club se compromete a usar lo recaudado solo para el proyecto publicado, a comprar lo presupuestado y a rendir cada etapa con el resumen de la compra, la factura y fotos del resultado.",
    "Club + revisa el presupuesto antes de publicar un proyecto y la rendición antes de abrir la etapa siguiente. Sin rendición aprobada no se abre una etapa nueva. Ante un incumplimiento, Club + puede suspender o dar de baja al club.",
    "El club es el único responsable del uso de la plata y de la ejecución del proyecto.",
  ]],
  ["Comisión de Club +", [
    "A quien aporta, Club + no le cobra nada. Club + le cobra al club hasta el 10% de lo recaudado, por el uso de la plataforma y por la revisión de presupuestos y rendiciones. Por eso la meta publicada de cada etapa ya incluye las comisiones.",
    "Los medios de pago pueden cobrar su propia comisión al club.",
  ]],
  ["Empresas", [
    "Una empresa puede hacer un aporte con agradecimiento, patrocinar un proyecto o igualar los aportes de la gente hasta un tope. Las condiciones se acuerdan con el club. Lo igualado suma al avance cuando la empresa transfiere y el club lo confirma.",
  ]],
  ["Lo que se publica", [
    "De quien aporta solo se publica el nombre, y se puede ocultar. Nunca se publican montos individuales, DNI ni correos. El tratamiento de los datos personales está explicado en la página Tus datos.",
  ]],
  ["Responsabilidad", [
    "Club + revisa presupuestos y rendiciones con la información que entrega el club, pero no garantiza el resultado del proyecto ni responde por incumplimientos del club. Ante un problema, Club + colabora con quien aportó para obtener una respuesta del club.",
  ]],
  ["Cambios y contacto", [
    `Estos términos pueden cambiar; la versión vigente es la publicada en esta página. Para consultas o reclamos: ${CORREO_CONTACTO}.`,
    "Rige la ley de la República Argentina. [Jurisdicción y datos del responsable: razón social, domicilio y CUIT.]",
  ]],
];

export default function Terminos() {
  return (
    <div className="media columna cuerpo entra" style={{ gap: 22 }}>
      <h1 className="frase frase-l">Términos y condiciones<span className="punto">.</span></h1>
      <p className="nota fuerte">Borrador para revisar con un abogado antes de recibir aportes reales.</p>
      {secciones.map(([titulo, parrafos], i) => (
        <section key={titulo} className="columna" style={{ gap: 8 }}>
          <h2 className="subtitulo"><span className="azul">{i + 1}.</span> {titulo}</h2>
          {parrafos.map((t) => <p key={t} className="parrafo">{t}</p>)}
        </section>
      ))}
      <p className="chico">
        Ver también <Link href="/privacidad" className="enlace">Tus datos</Link> y <Link href="/preguntas" className="enlace">Preguntas frecuentes</Link>.
      </p>
    </div>
  );
}
