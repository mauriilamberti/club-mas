import { CORREO_CONTACTO } from "@/lib/config";

export const metadata = { title: "Tus datos" };

export default function Privacidad() {
  const puntos = [
    ["Qué te pedimos", "Nombre, apellido, DNI y correo electrónico. Nada más."],
    ["Para qué los usamos", "Para mandarte la constancia de tu aporte y avisarte cuando el club rinde la etapa. El DNI lo usamos para identificar tu aporte: figura en tu constancia y nos permite ubicarlo si hay un reclamo o una transferencia dudosa."],
    ["Quién los ve", "El club al que aportaste y el equipo de Club +. En el sitio solo aparece tu nombre, y podés ocultarlo. Tu DNI, tu correo y el monto nunca se publican."],
    ["Tus derechos", `Podés pedir ver, corregir o borrar tus datos escribiendo a ${CORREO_CONTACTO}, según la Ley 25.326 de Protección de Datos Personales.`],
    ["Responsable", "[Nombre o razón social de quien opera Club +, domicilio y CUIT]"],
  ];
  return (
    <div className="media columna cuerpo entra">
      <h1 className="frase frase-l">Tus datos<span className="punto">.</span></h1>
      <p className="nota fuerte">Borrador para revisar con un abogado antes de publicar.</p>
      {puntos.map(([t, x]) => (
        <div key={t}>
          <h2 className="subtitulo">{t}</h2>
          <p className="parrafo" style={{ marginTop: 4 }}>{x}</p>
        </div>
      ))}
    </div>
  );
}
