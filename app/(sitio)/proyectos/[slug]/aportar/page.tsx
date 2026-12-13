import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { proyectoPorSlug } from "@/lib/datos";
import { mercadoPagoActivo } from "@/lib/mercadopago";
import { FormularioAporte } from "@/components/aportar";

export const metadata = { title: "Tu aporte" };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ monto?: string }> };

export default async function Aportar({ params, searchParams }: Props) {
  const p = await proyectoPorSlug((await params).slug);
  if (!p) notFound();
  if (!p.abierta) redirect(`/proyectos/${p.slug}`);
  const monto = Number((await searchParams).monto) || 0;

  return (
    <div className="angosta columna cuerpo entra">
      <div>
        <h1 className="titulo" style={{ fontSize: 26 }}>Tu aporte</h1>
        <p className="parrafo" style={{ marginTop: 4 }}>
          <Link href={`/proyectos/${p.slug}`}>{p.titulo}</Link> · {p.clubNombre}
        </p>
      </div>
      <FormularioAporte slug={p.slug} montoInicial={monto} simulado={!mercadoPagoActivo()} />
    </div>
  );
}
