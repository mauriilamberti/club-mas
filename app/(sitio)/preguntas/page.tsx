import { CORREO_CONTACTO } from "@/lib/config";

export const metadata = {
  title: "Preguntas frecuentes",
  description: "Cómo se aporta, quién recibe la plata, qué pasa si no se llega a la meta y cómo se rinde cada compra.",
};

const preguntas = [
  ["¿A dónde va mi plata?", "Directo a la cuenta del club dueño del proyecto. Club + no recibe ni guarda tu aporte."],
  ["¿Club + cobra algo?", "A vos, nada. Club + le cobra al club hasta 10% de lo recaudado por la plataforma y por revisar presupuestos y rendiciones."],
  ["¿Cómo sé que se gastó bien?", "Cada etapa se rinde con el resumen de la compra y fotos del resultado. Club + revisa la factura, y sin rendición no se abre la etapa siguiente."],
  ["¿Por qué piden mi DNI?", "Para identificar tu aporte: figura en tu constancia y nos permite ubicarlo si hay un reclamo o una transferencia dudosa. Nunca se publica."],
  ["¿Puede no aparecer mi nombre?", "Sí. Marcás una casilla al aportar y no figurás en la lista. Nunca se publican montos, DNI ni correos."],
  ["¿Recibo un comprobante?", "Te llega una constancia por correo. Por ahora los aportes no dan certificado para deducir impuestos."],
  ["Transferí y no aparece mi aporte", "Las transferencias quedan pendientes hasta que el club confirma que recibió la plata. Recién ahí suman a la barra."],
  ["¿Qué pasa si no se llega a la meta?", "Cada etapa tiene un plazo de 30 días. Si vence sin llegar a la meta, el club compra lo que alcance con lo recaudado y lo rinde igual, con resumen de la compra y fotos."],
  ["¿Puedo pedir que me devuelvan el aporte?", "Los aportes son voluntarios y no tienen devolución, porque el club los usa para la compra de la etapa. La única excepción es un error en el pago, por ejemplo un monto equivocado o un cobro duplicado: si nos avisás dentro de las 48 horas, se devuelve."],
  ["¿Qué pasa si el club no rinde?", "No se le abre la etapa siguiente y el proyecto queda marcado como pendiente de rendición a la vista de todos. Club + puede dar de baja al club de la plataforma."],
  ["¿Quién elige los proyectos?", "Los propone cada club. Antes de publicarlos, Club + revisa que el presupuesto tenga una cotización que lo respalde."],
  ["¿Qué es Club + Socios?", "Es el reconocimiento para quienes ya aportaron. Con tu primer aporte confirmado sos parte: entrás con tu correo, sin clave, y tenés una credencial para usar los beneficios que ofrecen los clubes y los comercios que acompañan. No tiene costo, no hay sorteos ni premios en plata."],
  ["Soy una empresa, ¿cómo aporto?", "Podés hacer un aporte con agradecimiento, patrocinar un proyecto o igualar lo que aporta la gente. En la página de cada proyecto hay un enlace para sumar a tu empresa: dejás tus datos y te contactamos."],
  ["Soy de un club, ¿cómo me sumo?", `Escribinos a ${CORREO_CONTACTO}. Firmamos un acuerdo simple, te damos acceso al panel y cargás tu primer proyecto.`],
];

export default function Preguntas() {
  return (
    <div className="media cuerpo entra">
      <h1 className="frase frase-l" style={{ marginBottom: 20 }}>Preguntas frecuentes<span className="punto">.</span></h1>
      {preguntas.map(([p, r], i) => (
        <details key={p} className="pregunta" open={i === 0}>
          <summary>{p}</summary>
          <p className="parrafo">{r}</p>
        </details>
      ))}
    </div>
  );
}
