import { CompartirHistorias } from "@/components/compartir";
import Link from "next/link";
import { urlBase } from "@/lib/config";
import { Copiar } from "@/components/formularios";
import { fraseTexto } from "@/components/piezas";
import { contextoPanel } from "../comun";

const MOMENTOS = {
  curso: { etiqueta: "En curso", nota: "La imagen se actualiza sola con el avance del proyecto." },
  completa: { etiqueta: "Etapa completa", nota: "Queda lista cuando la etapa llega al 100%." },
  rendida: { etiqueta: "Rendida", nota: "Queda lista cuando Club + aprueba la rendición." },
} as const;
type Momento = keyof typeof MOMENTOS;

export default async function Compartir({ searchParams }: { searchParams: Promise<{ momento?: string }> }) {
  const { activo: p, miembro } = await contextoPanel();
  if (!p) return <p className="parrafo">Cuando el proyecto esté publicado vas a poder compartirlo desde acá.</p>;
  const pedido = (await searchParams).momento ?? "curso";
  const momento: Momento = pedido in MOMENTOS ? (pedido as Momento) : "curso";
  const enlace = `${urlBase()}/proyectos/${p.slug}`;
  const imagen = `/api/compartir/${p.slug}?momento=${momento}`;
  const mensaje =
    momento === "curso"
      ? `${fraseTexto(p)} Sumate con lo que puedas: ${enlace}`
      : momento === "completa"
        ? `¡Llegamos! La etapa ${p.etapaNumero} de "${p.titulo}" está completa. Gracias a todos. ${enlace}`
        : `Ya se compró. Mirá las fotos y en qué se usó la plata: ${enlace}`;
  const correo = {
    completa: {
      asunto: `Llegamos: la etapa ${p.etapaNumero} de "${p.titulo}" está completa`,
      cuerpo: `Gracias a vos y a otras personas, ${miembro.clubNombre} juntó lo que hacía falta para la etapa ${p.etapaNumero}. Ahora el club compra y en unos días te mostramos las fotos y la rendición.`,
      enlace: "Ver el proyecto",
    },
    rendida: {
      asunto: "Ya se compró: mirá en qué se usó tu aporte",
      cuerpo: `${miembro.clubNombre} ya compró lo de la etapa ${p.etapaNumero}. Te mostramos cuánto se juntó, cuánto se gastó y las fotos de cómo quedó.`,
      enlace: "Ver la rendición y las fotos",
    },
  };

  return (
    <>
      <h1 className="titulo">Compartir<span className="punto">.</span></h1>
      <nav className="pildoras" aria-label="Momento del proyecto">
        {(Object.keys(MOMENTOS) as Momento[]).map((m) => (
          <Link key={m} href={`/panel/compartir?momento=${m}`} aria-current={m === momento ? "page" : undefined} scroll={false}>
            {MOMENTOS[m].etiqueta}
          </Link>
        ))}
      </nav>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="imagen-compartir" src={imagen} alt={mensaje} width={1080} height={1080} />
      <a href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener" className="boton">
        Enviar por WhatsApp
      </a>
      <div className="dos">
        <a href={imagen} download={`club-mas-${p.slug}-${momento}.png`} className="boton secundario">Descargar imagen</a>
        <Copiar texto={enlace} etiqueta="Copiar link" />
      </div>
      <h2 className="rotulo" style={{ marginTop: 8 }}>Para historias y estados</h2>
      <CompartirHistorias
        imagen={`/api/compartir/${p.slug}?formato=historia&momento=${momento}`}
        enlace={enlace}
        mensaje={mensaje.replace(enlace, "").trim()}
        archivo={`club-mas-${p.slug}-${momento}-historia.png`}
      />
      <p className="chico">
        {MOMENTOS[momento].nota} Al pegar el link en WhatsApp también aparece una vista previa con la frase y la barra.
      </p>

      {momento !== "curso" && (
        <section>
          <h2 className="rotulo" style={{ marginBottom: 8 }}>Aviso por correo a quienes aportaron</h2>
          <div className="bloque" style={{ paddingTop: 12, gap: 6 }}>
            <p className="chico">De Club + · para {p.aportes} personas</p>
            <p style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>{correo[momento].asunto}</p>
            <p className="parrafo">{correo[momento].cuerpo}</p>
            <p className="azul" style={{ fontSize: 14, fontWeight: 600 }}>{correo[momento].enlace}</p>
          </div>
          <p className="chico" style={{ marginTop: 10 }}>
            Sale solo, una vez, {momento === "completa" ? "cuando la etapa llega a la meta" : "cuando Club + aprueba la rendición"}.
            Cada correo trae un enlace para no recibir más avisos.
          </p>
        </section>
      )}
    </>
  );
}
