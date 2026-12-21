import { notFound, redirect } from "next/navigation";
import { enviarComprobante } from "@/app/acciones";
import { aportePorId, clubPorId } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { Copiar, Formulario } from "@/components/formularios";

export const metadata = { title: "Transferir al club", robots: { index: false } };

export default async function Transferencia({ params }: { params: Promise<{ id: string }> }) {
  const aporte = await aportePorId((await params).id);
  if (!aporte || aporte.medio !== "transferencia") notFound();
  if (aporte.estado !== "iniciado") redirect(`/aportes/${aporte.id}/pendiente`);
  const club = (await clubPorId(aporte.clubId))!;

  return (
    <div className="angosta columna cuerpo entra">
      <div>
        <h1 className="titulo" style={{ fontSize: 26 }}>Transferir {pesos(aporte.monto)}</h1>
        <p className="parrafo" style={{ marginTop: 4 }}>{aporte.proyectoTitulo} · {aporte.clubNombre}</p>
      </div>
      <div className="bloque" style={{ gap: 12 }}>
        <p className="chico">1. Transferí a la cuenta del club</p>
        <div>
          <p className="chico">Alias</p>
          <p style={{ fontSize: 20, fontWeight: 600 }}>{club.alias}</p>
        </div>
        <div>
          <p className="chico">Titular</p>
          <p style={{ fontSize: 15, fontWeight: 500 }}>{club.titular} · CUIT {club.cuit}</p>
        </div>
        <Copiar texto={club.alias} etiqueta="Copiar alias" />
      </div>
      <Formulario accion={enviarComprobante} enviar="Enviar comprobante">
        <input type="hidden" name="id" value={aporte.id} />
        <div className="bloque">
          <label className="campo" style={{ fontWeight: 400, fontSize: 13, color: "var(--texto-2)" }}>
            2. Subí el comprobante (foto o PDF, hasta 4 MB)
            <input type="file" name="comprobante" accept="image/jpeg,image/png,image/webp,application/pdf" required />
          </label>
        </div>
      </Formulario>
      <p className="chico">Tu aporte suma a la barra cuando el club confirma que recibió la transferencia.</p>
    </div>
  );
}
