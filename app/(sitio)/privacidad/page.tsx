import { CORREO_CONTACTO } from "@/lib/config";

export const metadata = {
  title: "Tus datos",
  description: "Qué datos te pedimos al aportar, quién los ve, cuánto tiempo los guardamos y cómo pedir que los borremos.",
};

export default function Privacidad() {
  const puntos = [
    ["Qué te pedimos", "Nombre, apellido, DNI y correo electrónico. Nada más."],
    ["Para qué los usamos", "Para mandarte la constancia de tu aporte y avisarte cuando el club rinde la etapa. El DNI lo usamos para identificar tu aporte: figura en tu constancia y nos permite ubicarlo si hay un reclamo o una transferencia dudosa."],
    ["Quién los ve", "El club al que aportaste y el equipo de Club +. En el sitio solo aparece tu nombre, y podés ocultarlo. Tu DNI, tu correo y el monto nunca se publican."],
    ["Con quién se comparten", "Con el club al que aportaste y con los servicios que hacen funcionar el sitio: el medio de pago que elijas (Mercado Pago), el alojamiento del sitio y de la base de datos, y el servicio de envío de correos. Algunos de esos servicios guardan los datos fuera de la Argentina. No vendemos ni cedemos tus datos para publicidad."],
    ["Cuánto tiempo los guardamos", "Mientras el proyecto esté en curso y después el tiempo necesario para responder reclamos y cumplir obligaciones legales y contables. Podés pedir antes que los borremos."],
    ["Ver o borrar tus datos", "Podés pedirnos en cualquier momento qué datos tuyos guardamos, o que los borremos. Al borrarlos, tus aportes quedan en las cuentas del proyecto sin tu nombre, DNI ni correo."],
    ["Correos que te mandamos", "La constancia de tu aporte, un aviso cuando se completa la etapa y otro cuando el club la rinde. Cada correo trae un enlace para no recibir más avisos."],
    ["Si sos de una empresa", "La razón social, el CUIT y los datos de contacto que cargás en una propuesta los ven solo el club y el equipo de Club +. Se publica únicamente el nombre con el que la empresa elige aparecer."],
    ["Tus derechos", `Podés pedir ver, corregir o borrar tus datos escribiendo a ${CORREO_CONTACTO}, según la Ley 25.326 de Protección de Datos Personales. La Agencia de Acceso a la Información Pública es el órgano de control de esa ley y recibe denuncias y reclamos.`],
    ["Responsable", "[Nombre o razón social de quien opera Club +, domicilio y CUIT]"],
  ];
  return (
    <div className="media columna cuerpo entra">
      <h1 className="frase frase-l">Tus datos<span className="punto">.</span></h1>
      <p className="nota fuerte">Borrador para revisar con un abogado antes de recibir aportes reales.</p>
      {puntos.map(([t, x]) => (
        <div key={t}>
          <h2 className="subtitulo">{t}</h2>
          <p className="parrafo" style={{ marginTop: 4 }}>{x}</p>
        </div>
      ))}
    </div>
  );
}
