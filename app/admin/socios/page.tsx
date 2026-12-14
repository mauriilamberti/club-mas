import Link from "next/link";
import { accionCrearBeneficio } from "@/app/acciones";
import { clubesAdmin } from "@/lib/datos";
import { beneficiosCargados, sociosPorNivel } from "@/lib/socios";
import { Formulario } from "@/components/formularios";
import { CamposBeneficio, ListaBeneficios } from "@/components/beneficios-panel";

export default async function AdminSocios() {
  const [resumen, lista, clubes] = await Promise.all([sociosPorNivel(), beneficiosCargados(), clubesAdmin()]);
  return (
    <>
      <section className="columna">
        <h1 className="titulo">Club + Socios<span className="punto">.</span></h1>
        <p className="parrafo">
          Es socia toda persona con al menos un aporte confirmado. Entra con su correo, sin clave, y ve su credencial y
          los beneficios. <Link href="/socios" className="enlace">Ver la página pública</Link>
        </p>
        <div className="cifras">
          <div><b>{resumen.total}</b><span>personas que ya son socias</span></div>
          {resumen.niveles.map((n) => (
            <div key={n.nivel}><b>{n.personas}</b><span>{n.nombre}</span></div>
          ))}
          <div><b>{resumen.conCredencial}</b><span>abrieron su credencial</span></div>
        </div>
      </section>

      <section className="columna">
        <h2 className="titulo">Beneficios<span className="punto">.</span></h2>
        <p className="parrafo">
          Los que carga un club desde su panel esperan tu aprobación antes de publicarse. Los que cargás vos acá, en nombre de un club o de un comercio, salen directo. Podés pausar cualquiera.
        </p>
        {lista.length === 0 && <p className="parrafo">Todavía no hay ninguno.</p>}
        <ListaBeneficios lista={lista} admin />
      </section>

      <section className="columna">
        <h2 className="titulo">Sumar un beneficio<span className="punto">.</span></h2>
        <Formulario accion={accionCrearBeneficio} enviar="Publicar beneficio">
          <label className="campo">
            Lo ofrece una entidad
            <select name="club" defaultValue="">
              <option value="">No, es de un comercio o empresa</option>
              {clubes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </label>
          <label className="campo">
            Nombre del comercio o empresa
            <input type="text" name="ofrece" maxLength={80} />
            <span className="ayuda">Solo si no elegiste una entidad arriba.</span>
          </label>
          <CamposBeneficio />
        </Formulario>
      </section>
    </>
  );
}
