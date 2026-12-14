import { accionEnviarRendicion } from "@/app/acciones";
import { calcularSobrante, etapasDeProyecto, rendicionDeEtapa } from "@/lib/datos";
import { COMISION, comisionDe, DIAS_PARA_RENDIR } from "@/lib/config";
import { fechaLarga, pesos } from "@/lib/formato";
import { Formulario } from "@/components/formularios";
import { contextoPanel } from "../comun";

export default async function Rendir({ searchParams }: { searchParams: Promise<{ enviada?: string }> }) {
  const { activo: p } = await contextoPanel();
  if (!p) return <p className="parrafo">Cuando haya un proyecto publicado vas a rendir acá cada etapa.</p>;
  const etapas = await etapasDeProyecto(p.id);
  const etapa = etapas.find((e) => e.id === p.etapaId)!;
  const rendicion = await rendicionDeEtapa(etapa.id);
  const lista = etapa.estado === "completa" || (etapa.estado === "en_curso" && (p.vencida || p.estado === "cancelado"));
  const enviada = (await searchParams).enviada;
  const siguiente = p.estado === "cancelado" ? undefined : etapas.find((e) => e.numero === etapa.numero + 1);

  return (
    <>
      <div>
        <p className="chico">Etapa {etapa.numero} · {etapa.titulo}</p>
        <h1 className="titulo" style={{ marginTop: 6 }}>Rendir la etapa<span className="punto">.</span></h1>
      </div>
      <p className="parrafo">
        Se rinde cuando la etapa llega a la meta o cuando vence el plazo. Sin rendición aprobada
        {siguiente ? ` no se abre la etapa ${siguiente.numero}.` : " el proyecto no se da por terminado."}
      </p>

      {rendicion?.estado === "devuelta" && (
        <p className="error" role="alert">
          Club + pidió correcciones: {rendicion.observaciones} Corregí lo que haga falta y volvé a enviarla.
        </p>
      )}
      {rendicion?.estado !== "devuelta" && (enviada || rendicion?.estado === "en_revision") && (
        <p className="nota fuerte">
          Rendición enviada. Club + la está revisando; cuando la apruebe se publica y avisa por correo a quienes
          aportaron. Mientras tanto podés corregirla y volver a enviarla.
        </p>
      )}

      {lista && p.rendirHasta && rendicion?.estado !== "en_revision" && (
        <p className={p.rendicionAtrasada ? "error" : "nota"} role={p.rendicionAtrasada ? "alert" : undefined}>
          {p.rendicionAtrasada
            ? `El plazo de ${DIAS_PARA_RENDIR} días para rendir venció el ${fechaLarga(p.rendirHasta)}. La página del proyecto ya lo muestra. Cargá la rendición cuanto antes.`
            : `Hay ${DIAS_PARA_RENDIR} días para rendir: hasta el ${fechaLarga(p.rendirHasta)}.`}
        </p>
      )}

      {!lista ? (
        <div className="bloque">
          <p className="parrafo">
            La etapa todavía está en curso: lleva {pesos(p.recaudado)} de {pesos(p.meta)} ({p.pct}%). Cuando llegue a
            la meta o venza el plazo se habilita el formulario.
          </p>
        </div>
      ) : (
        <>
          <div style={{ borderTop: "2px solid var(--marino)" }}>
            <div className="fila"><span className="gris">Recaudado en la etapa</span><b>{pesos(etapa.recaudado)}</b></div>
            <div className="fila"><span className="gris">Comisión de Club + ({Math.round(COMISION * 100)}%)</span><b>{pesos(comisionDe(etapa.recaudado, etapa.arrastre))}</b></div>
            <div className="fila"><span className="gris">Disponible para la compra</span><b>{pesos(calcularSobrante(etapa.recaudado, 0, etapa.arrastre))}</b></div>
          </div>
          <Formulario accion={accionEnviarRendicion} enviar={rendicion ? "Volver a enviar la rendición" : "Enviar rendición a Club +"}>
            <input type="hidden" name="proyecto" value={p.id} />
            <input type="hidden" name="etapa" value={etapa.id} />
            <label className="campo">Proveedor<input type="text" name="proveedor" required maxLength={120} defaultValue={rendicion?.proveedor} /></label>
            <div className="dos">
              <label className="campo">Monto gastado<input type="number" name="monto" placeholder="$" min={1} required defaultValue={rendicion?.montoGastado} /></label>
              <label className="campo">Fecha de compra<input type="date" name="fecha" required defaultValue={rendicion?.fechaCompra} /></label>
            </div>
            <label className="campo">
              Factura (no se publica)
              <input type="file" name="factura" accept="image/jpeg,image/png,image/webp,application/pdf" />
              <span className="ayuda">La ven solo el club y Club +, como respaldo.</span>
            </label>
            <div className="dos">
              <label className="campo">Foto de antes<input type="file" name="foto_antes" accept="image/jpeg,image/png,image/webp" /></label>
              <label className="campo">Foto de después<input type="file" name="foto_despues" accept="image/jpeg,image/png,image/webp" /></label>
            </div>
            {!siguiente && (
              <label className="campo">
                Si sobra plata, ¿en qué la va a usar el club?
                <textarea name="destino" rows={2} maxLength={300} defaultValue={rendicion?.destinoSobrante} />
                <span className="ayuda">No hay otra etapa, así que el sobrante queda en el club. Lo que escribas acá se publica en la rendición.</span>
              </label>
            )}
            <label className="campo">
              Contá cómo quedó
              <textarea name="texto" rows={3} maxLength={600} defaultValue={rendicion?.texto} />
            </label>
          </Formulario>
          <p className="chico">{siguiente ? "Lo que sobre después de la compra pasa a la etapa siguiente." : "Lo que sobre queda en el club, con el destino que declares."} Cada archivo puede pesar hasta 4 MB.</p>
        </>
      )}
    </>
  );
}
