import Link from "next/link";
import { notFound } from "next/navigation";
import { enviarPropuesta } from "@/app/acciones";
import { proyectoPorSlug } from "@/lib/datos";
import { Formulario } from "@/components/formularios";
import { Tilde } from "@/components/piezas";

export const metadata = { title: "Empresas" };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ enviada?: string }> };

const OPCIONES = [
  ["aporte", "Aporte con agradecimiento", "El nombre de la empresa aparece en el muro y el club la menciona en sus redes."],
  ["patrocinio", "Patrocinio del proyecto", "La empresa figura como patrocinadora del proyecto. El club factura el aporte como publicidad."],
  ["igualacion", "Igualar los aportes", "La empresa pone un tope y duplica cada aporte de la gente hasta agotarlo. Transfiere al final lo que se juntó."],
];

export default async function Empresas({ params, searchParams }: Props) {
  const p = await proyectoPorSlug((await params).slug);
  if (!p) notFound();

  if ((await searchParams).enviada) {
    return (
      <div className="angosta columna cuerpo entra" style={{ textAlign: "center", alignItems: "center" }}>
        <Tilde lado={48} />
        <h1 className="titulo">Recibimos la propuesta<span className="punto">.</span></h1>
        <p className="parrafo">
          El equipo de Club + y {p.clubNombre} se van a comunicar para coordinar los detalles. Todavía no se cobró nada.
        </p>
        <Link href={`/proyectos/${p.slug}`} className="boton secundario ancho">Volver al proyecto</Link>
      </div>
    );
  }

  return (
    <div className="angosta columna cuerpo entra">
      <div>
        <h1 className="titulo" style={{ fontSize: 26 }}>Sumá tu empresa</h1>
        <p className="parrafo" style={{ marginTop: 4 }}>
          <Link href={`/proyectos/${p.slug}`}>{p.titulo}</Link> · {p.clubNombre}
        </p>
      </div>
      <Formulario accion={enviarPropuesta} enviar="Enviar propuesta">
        <input type="hidden" name="slug" value={p.slug} />
        <fieldset className="opciones">
          <legend className="rotulo">Cómo quiere sumarse</legend>
          {OPCIONES.map(([valor, nombre, ayuda], i) => (
            <label key={valor} className="opcion">
              <input type="radio" name="tipo" value={valor} defaultChecked={i === 0} />
              <span><b>{nombre}</b><br /><span className="chico">{ayuda}</span></span>
            </label>
          ))}
        </fieldset>
        <label className="campo">
          Monto, o tope si iguala los aportes
          <input type="text" inputMode="numeric" name="monto" placeholder="$" required />
        </label>
        <label className="campo">
          Nombre con el que quiere aparecer
          <input type="text" name="nombre_visible" required maxLength={60} placeholder="Ferretería El Tornillo" />
        </label>
        <label className="campo">Razón social<input type="text" name="razon_social" maxLength={100} /></label>
        <label className="campo">CUIT<input type="text" name="cuit" inputMode="numeric" maxLength={13} placeholder="30-00000000-0" /></label>
        <label className="campo">Con quién hablamos<input type="text" name="contacto" required maxLength={80} /></label>
        <label className="campo">Correo electrónico<input type="email" name="email" required maxLength={120} /></label>
        <label className="campo">Teléfono<input type="tel" name="telefono" maxLength={30} /></label>
        <p className="chico">
          No se cobra nada en este paso. La razón social, el CUIT y los datos de contacto no se publican.
        </p>
      </Formulario>
    </div>
  );
}
