import Link from "next/link";
import { notFound } from "next/navigation";
import { adminCambiarEscudo, adminQuitarFoto, adminSubirFoto } from "@/app/acciones";
import { MAXIMO_FOTOS_CLUB, clubPorId, fotosDeClub } from "@/lib/datos";
import { Formulario } from "@/components/formularios";
import { Escudo } from "@/components/piezas";

const AVISOS: Record<string, string> = {
  escudo: "Listo: el escudo quedó cargado. Ya se ve en todo el sitio.",
  foto: "Listo: la foto quedó cargada en la sección del club.",
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> };

export default async function IdentidadClub({ params, searchParams }: Props) {
  const club = await clubPorId(Number((await params).id) || 0);
  if (!club) notFound();
  const fotos = await fotosDeClub(club.id);
  const aviso = AVISOS[(await searchParams).ok ?? ""];

  return (
    <>
      {aviso && <p className="nota fuerte">{aviso}</p>}
      <section className="columna">
        <div>
          <p className="chico"><Link href="/admin/clubes" className="enlace">Clubes</Link> · {club.nombre}</p>
          <h1 className="titulo" style={{ marginTop: 6 }}>Escudo y fotos<span className="punto">.</span></h1>
          <p className="parrafo" style={{ marginTop: 6 }}>
            Lo que cargues acá se ve en el inicio, en la página del club y en sus proyectos.{" "}
            <Link href={`/clubes/${club.slug}?ver=club`} className="enlace">Ver cómo queda</Link>
          </p>
        </div>
        <Formulario accion={adminCambiarEscudo} enviar={club.escudoId ? "Cambiar escudo" : "Subir escudo"}>
          <input type="hidden" name="club" value={club.id} />
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Escudo id={club.escudoId} nombre={club.nombre} clase="grande" />
            <label className="campo" style={{ flex: 1 }}>
              Escudo
              <input type="file" name="escudo" accept="image/png,image/jpeg,image/webp" required />
              <span className="ayuda">PNG con fondo transparente si lo tienen. Hasta 4 MB.</span>
            </label>
          </div>
        </Formulario>
      </section>

      <section className="columna">
        <h2 className="titulo">Fotos<span className="punto">.</span></h2>
        <p className="chico">{fotos.length} de {MAXIMO_FOTOS_CLUB}. Se ven en la pestaña Club de la entidad.</p>
        <div className="fotos-club">
          {fotos.map((f) => (
            <figure key={f.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/archivos/${f.archivoId}`} alt={f.pie || `Foto de ${club.nombre}`} />
              <figcaption style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span>{f.pie}</span>
                <form action={adminQuitarFoto}>
                  <input type="hidden" name="club" value={club.id} />
                  <input type="hidden" name="id" value={f.id} />
                  <button className="boton-texto">Quitar</button>
                </form>
              </figcaption>
            </figure>
          ))}
        </div>
        {fotos.length < MAXIMO_FOTOS_CLUB && (
          <Formulario accion={adminSubirFoto} enviar="Subir foto" secundario>
            <input type="hidden" name="club" value={club.id} />
            <label className="campo">
              Nueva foto
              <input type="file" name="foto" accept="image/png,image/jpeg,image/webp" required />
              <span className="ayuda">JPG, PNG o WebP. Hasta 4 MB.</span>
            </label>
            <label className="campo">
              Pie de foto
              <input type="text" name="pie" maxLength={80} placeholder="Entrenamiento de la sub 12" />
            </label>
          </Formulario>
        )}
      </section>
    </>
  );
}
