import Link from "next/link";
import { notFound } from "next/navigation";
import { etapasDeProyecto, proyectoPorSlug, rendicionDeEtapa } from "@/lib/datos";
import { COMISION, comisionDe } from "@/lib/config";
import { fechaLarga, pesos } from "@/lib/formato";

export const metadata = { title: "Rendición" };

type Props = { params: Promise<{ slug: string; numero: string }> };

export default async function PaginaRendicion({ params }: Props) {
  const { slug, numero } = await params;
  const p = await proyectoPorSlug(slug);
  if (!p || (p.estado !== "publicado" && p.estado !== "finalizado")) notFound();
  const etapas = await etapasDeProyecto(p.id);
  const etapa = etapas.find((e) => e.numero === Number(numero));
  const r = etapa ? await rendicionDeEtapa(etapa.id) : null;
  // La rendición es pública recién cuando Club + la aprobó.
  if (!etapa || !r || r.estado !== "aprobada") notFound();
  const comision = comisionDe(r.recaudado, etapa.arrastre);
  const llego = r.recaudado >= etapa.meta;
  const siguiente = etapas.find((e) => e.numero === etapa.numero + 1);

  return (
    <div className="angosta columna cuerpo entra">
      <div>
        <h1 className="titulo" style={{ fontSize: 26 }}>Rendición de la etapa {etapa.numero}</h1>
        <p className="parrafo" style={{ marginTop: 4 }}>
          {etapa.titulo} · <Link href={`/proyectos/${p.slug}`}>{p.titulo}</Link> · {p.clubNombre}
        </p>
      </div>

      <div className="bloque">
        <div className="fila-gigante" style={{ alignItems: "baseline" }}>
          <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: -1 }}>
            {Math.min(100, Math.floor((r.recaudado / etapa.meta) * 100))}%
          </span>
          <span className="chico">{llego ? "Etapa completa" : "Cerró por plazo, sin llegar a la meta"}</span>
        </div>
        <div style={{ height: 6, background: "var(--azul)" }} />
        <div>
          <div className="fila"><span className="gris">Se recaudó</span><b>{pesos(r.recaudado)}</b></div>
          <div className="fila"><span className="gris">Comisión de Club + ({Math.round(COMISION * 100)}%)</span><b>{pesos(comision)}</b></div>
          <div className="fila"><span className="gris">Se gastó</span><b>{pesos(r.montoGastado)}</b></div>
          <div className="fila">
            <span className="gris">{siguiente ? `Sobrante, pasó a la etapa ${siguiente.numero}` : "Sobrante"}</span>
            <b>{pesos(r.sobrante)}</b>
          </div>
        </div>
        {!siguiente && r.sobrante > 0 && (
          <p className="chico">
            El sobrante queda en el club.{r.destinoSobrante ? ` El club declaró que lo va a usar para: ${r.destinoSobrante}` : ""}
          </p>
        )}
      </div>

      <div className="bloque">
        <h2 className="subtitulo">Resumen de la compra</h2>
        <div>
          <div className="fila"><span className="gris">Proveedor</span><span>{r.proveedor}</span></div>
          <div className="fila"><span className="gris">Fecha</span><span>{fechaLarga(r.fechaCompra)}</span></div>
          <div className="fila"><span className="gris">Monto</span><b>{pesos(r.montoGastado)}</b></div>
        </div>
        <p className="chico">Club + verificó la factura de esta compra y la guarda como respaldo.</p>
      </div>

      <div>
        <h2 className="subtitulo" style={{ marginBottom: 8 }}>Fotos del resultado</h2>
        <div className="fotos">
          {/* eslint-disable @next/next/no-img-element */}
          {r.fotoAntesId ? <img className="foto" src={`/api/archivos/${r.fotoAntesId}`} alt="Antes" /> : <div className="foto">Antes</div>}
          {r.fotoDespuesId ? <img className="foto" src={`/api/archivos/${r.fotoDespuesId}`} alt="Después" /> : <div className="foto">Después</div>}
        </div>
        {r.texto && <p className="parrafo" style={{ marginTop: 10 }}>{r.texto}</p>}
      </div>

      <p className="chico fuerte">
        Rendición revisada por Club + el {fechaLarga(r.revisadaEl)}. Sin ella no se abre la etapa siguiente.
      </p>
      {p.abierta && (
        <Link href={`/proyectos/${p.slug}/aportar`} className="boton ancho">Aportar a la etapa {p.etapaNumero}</Link>
      )}
    </div>
  );
}
