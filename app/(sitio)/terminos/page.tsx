export const metadata = { title: "Términos" };

const puntos = [
  "Qué es Club + y qué no es: una plataforma que conecta, no quien recibe ni administra la plata.",
  "Los aportes son voluntarios y van a la cuenta del club. Sin recompensas ni beneficio fiscal por ahora.",
  "Comisión que Club + cobra al club: hasta 10%.",
  "Si una etapa no llega a la meta en su plazo, el club compra lo que alcance con lo recaudado y lo rinde igual. No hay devolución de aportes.",
  "Obligación del club de ejecutar y rendir cada etapa, y qué pasa si no lo hace.",
  "Aportes por transferencia: quedan pendientes hasta que el club los confirma.",
  "Datos personales, contacto y jurisdicción.",
];

export default function Terminos() {
  return (
    <div className="media columna cuerpo entra" style={{ gap: 14 }}>
      <h1 className="frase frase-l">Términos<span className="punto">.</span></h1>
      <p className="nota fuerte">Índice de lo que tiene que cubrir. El texto legal lo redacta un abogado.</p>
      {puntos.map((t, i) => (
        <div key={i} style={{ display: "flex", gap: 14, borderTop: "1px solid var(--linea)", paddingTop: 12 }}>
          <span className="azul" style={{ flex: "none", width: 28, fontSize: 20, fontWeight: 800 }}>{i + 1}</span>
          <p style={{ fontSize: 15, lineHeight: 1.45 }}>{t}</p>
        </div>
      ))}
    </div>
  );
}
