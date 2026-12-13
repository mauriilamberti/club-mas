import Link from "next/link";
import { guardarClub, publicarNota, quitarFoto, subirFotoClub } from "@/app/acciones";
import { MAXIMO_FOTOS_CLUB, clubPorId, fotosDeClub, notasDeClub } from "@/lib/datos";
import { fechaLarga } from "@/lib/formato";
import { exigirClub } from "@/lib/sesion";
import { Formulario } from "@/components/formularios";
import { Escudo } from "@/components/piezas";

/** Identidad del club: lo que se ve en su sección del sitio. */
export default async function PanelClub({ searchParams }: { searchParams: Promise<{ guardado?: string }> }) {
  const m = await exigirClub();
  const club = (await clubPorId(m.clubId))!;
  const [fotos, notas] = await Promise.all([fotosDeClub(club.id), notasDeClub(club.id)]);
  const guardado = (await searchParams).guardado;

  return (
    <>
      <div>
        <h1 className="titulo">Tu club<span className="punto">.</span></h1>
        <p className="parrafo" style={{ marginTop: 6 }}>
          Esto es lo que la gente ve en la sección del club.{" "}
          <Link href={`/clubes/${club.slug}?ver=club`} className="enlace">Ver cómo queda</Link>
        </p>
      </div>
      {guardado && <p className="nota fuerte">Guardado. Ya se ve en el sitio.</p>}

      <Formulario accion={guardarClub} enviar="Guardar">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Escudo id={club.escudoId} nombre={club.nombre} clase="grande" />
          <label className="campo" style={{ flex: 1 }}>
            Escudo
            <input type="file" name="escudo" accept="image/png,image/jpeg,image/webp" />
            <span className="ayuda">PNG con fondo transparente si lo tienen. Hasta 4 MB.</span>
          </label>
        </div>
        <div className="dos">
          <label className="campo">Barrio<input type="text" name="barrio" maxLength={60} defaultValue={club.barrio} /></label>
          <label className="campo">Ciudad<input type="text" name="ciudad" maxLength={60} defaultValue={club.ciudad} /></label>
        </div>
        <label className="campo">
          Quiénes somos
          <textarea name="historia" rows={4} maxLength={800} defaultValue={club.historia} placeholder="Cuándo nació el club, de qué barrio es, qué representa" />
        </label>
        <label className="campo">
          Quién lo conduce
          <textarea name="conduccion" rows={2} maxLength={400} defaultValue={club.conduccion} placeholder="Presidente y comisión directiva, con nombre y cargo" />
        </label>
        <label className="campo">
          Qué hacemos
          <textarea name="actividades" rows={2} maxLength={400} defaultValue={club.actividades} placeholder="Disciplinas, categorías y cuántos chicos y chicas entrenan" />
        </label>
      </Formulario>

      <section className="bloque">
        <h2 className="subtitulo">Fotos · {fotos.length} de {MAXIMO_FOTOS_CLUB}</h2>
        {fotos.length === 0 && <p className="parrafo">Todavía no hay fotos. Las fotos reales del club son lo que más confianza da a quien va a aportar.</p>}
        <div className="fotos-club">
          {fotos.map((f) => (
            <figure key={f.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/archivos/${f.archivoId}`} alt={f.pie} />
              <figcaption>
                {f.pie}
                <form action={quitarFoto}>
                  <input type="hidden" name="id" value={f.id} />
                  <button className="boton-texto">Quitar</button>
                </form>
              </figcaption>
            </figure>
          ))}
        </div>
        {fotos.length < MAXIMO_FOTOS_CLUB && (
          <Formulario accion={subirFotoClub} enviar="Subir foto" secundario>
            <label className="campo">
              Nueva foto
              <input type="file" name="foto" accept="image/png,image/jpeg,image/webp" required />
            </label>
            <label className="campo">
              Qué se ve (opcional)
              <input type="text" name="pie" maxLength={80} placeholder="La sexta después del clásico" />
            </label>
          </Formulario>
        )}
      </section>

      <section className="bloque">
        <h2 className="subtitulo">Notas</h2>
        {notas.map((n) => (
          <p key={n.fecha + n.texto} className="parrafo">
            <span className="fuerte">{fechaLarga(n.fecha)}.</span> {n.texto}
          </p>
        ))}
        <Formulario accion={publicarNota} enviar="Publicar nota" secundario>
          <label className="campo">
            Novedad corta del club
            <input type="text" name="nota" maxLength={200} required />
          </label>
        </Formulario>
      </section>
    </>
  );
}
