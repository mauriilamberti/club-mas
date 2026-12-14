import Link from "next/link";
import { accionBeneficioClub } from "@/app/acciones";
import { exigirClub } from "@/lib/sesion";
import { beneficiosCargados } from "@/lib/socios";
import { Formulario } from "@/components/formularios";
import { CamposBeneficio, ListaBeneficios } from "@/components/beneficios-panel";

export default async function BeneficiosClub() {
  const m = await exigirClub();
  const lista = await beneficiosCargados(m.clubId);
  return (
    <>
      <section className="columna">
        <h1 className="titulo">Beneficios<span className="punto">.</span></h1>
        <p className="parrafo">
          Quienes aportaron a cualquier proyecto son parte de <Link href="/socios" className="enlace">Club + Socios</Link> y
          muestran su credencial desde el celular. Acá cargás lo que el club les quiere dar: una entrada, un descuento
          en la cantina, un mes de cuota. No tiene costo. Club + lo revisa antes de publicarlo y después lo podés pausar cuando quieras.
        </p>
        {lista.length === 0 && <p className="parrafo">Todavía no cargaron ninguno.</p>}
        <ListaBeneficios lista={lista} />
      </section>
      <section className="columna">
        <h2 className="titulo">Sumar un beneficio<span className="punto">.</span></h2>
        <Formulario accion={accionBeneficioClub} enviar="Enviar a Club +">
          <CamposBeneficio />
        </Formulario>
      </section>
    </>
  );
}
