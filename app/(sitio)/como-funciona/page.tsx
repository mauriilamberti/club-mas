import Link from "next/link";

export const metadata = {
  title: "Cómo funciona",
  description: "Cada club publica un proyecto por etapas, la gente aporta y el club rinde cada compra con factura y fotos.",
};

const pasos = [
  ["Elegís un proyecto", "Cada proyecto es algo concreto que un club necesita. Club + revisa el presupuesto antes de publicarlo y lo divide en etapas chicas."],
  ["Aportás en dos minutos", "Sin crear una cuenta. Pagás con Mercado Pago o por transferencia, y la plata va directo a la cuenta del club."],
  ["Ves en qué se gastó", "Cuando una etapa se completa, el club compra y publica el resumen de la compra con fotos. Sin esa rendición no se abre la etapa siguiente."],
];

export default function ComoFunciona() {
  return (
    <div className="media columna cuerpo entra" style={{ gap: 28 }}>
      <h1 className="frase frase-l">Tres pasos y la plata llega al club<span className="punto">.</span></h1>
      {pasos.map(([titulo, texto], i) => (
        <div key={titulo} className="bloque" style={{ paddingTop: 14, gap: 4 }}>
          <div className="numero-paso">{i + 1}</div>
          <h2 style={{ fontSize: 20, fontWeight: 600, marginTop: 6 }}>{titulo}</h2>
          <p className="parrafo">{texto}</p>
        </div>
      ))}
      <Link href="/" className="boton" style={{ alignSelf: "flex-start" }}>
        Ver proyectos <span className="mas" aria-hidden="true">+</span>
      </Link>
      <p className="chico">
        ¿Dudas? Mirá las <Link href="/preguntas" className="enlace">preguntas frecuentes</Link>.
      </p>
    </div>
  );
}
