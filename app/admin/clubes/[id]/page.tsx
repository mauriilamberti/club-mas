import Link from "next/link";
import { notFound } from "next/navigation";
import { adminCambiarEscudo, adminQuitarFoto, adminSubirFoto } from "@/app/acciones";
import { adminEditarClub, adminSuspenderClub } from "@/app/acciones-control";
import { MAXIMO_FOTOS_CLUB, clubPorId, fotosDeClub, ligas } from "@/lib/datos";
import { Formulario } from "@/components/formularios";
import { Escudo } from "@/components/piezas";

const AVISOS: Record<string, string> = {
  escudo: "Listo: el escudo quedó cargado. Ya se ve en todo el sitio.",
  ficha: "Listo: la ficha quedó guardada.",
  suspendido: "La entidad quedó suspendida: sus proyectos no reciben aportes y sus usuarios no pueden entrar.",
  reactivado: "La entidad volvió a estar activa.",
  foto: "Listo: la foto quedó cargada en la sección del club.",
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> };

export default async function IdentidadClub({ params, searchParams }: Props) {
  const club = await clubPorId(Number((await params).id) || 0);
  if (!club) notFound();
  const [fotos, listaLigas] = await Promise.all([fotosDeClub(club.id), ligas()]);
  const aviso = AVISOS[(await searchParams).ok ?? ""];

  return (
    <>
      {aviso && <p className="nota fuerte">{aviso}</p>}
      <section className="columna">
        <div>
          <p className="chico"><Link href="/admin/clubes" className="enlace">Clubes</Link> · {club.nombre}</p>
          <h1 className="titulo" style={{ marginTop: 6 }}>{club.nombre}<span className="punto">.</span></h1>
          <p className="parrafo" style={{ marginTop: 6 }}>
            {club.suspendido ? <b className="azul">Suspendida. </b> : null}
            Lo que cargues acá se ve en el inicio, en la página del club y en sus proyectos.{" "}
            <Link href={`/clubes/${club.slug}?ver=club`} className="enlace">Ver cómo queda</Link>
          </p>
        </div>
        <Formulario accion={adminEditarClub} enviar="Guardar ficha">
          <input type="hidden" name="club" value={club.id} />
          <label className="campo">Nombre<input type="text" name="nombre" required maxLength={80} defaultValue={club.nombre} /></label>
          <label className="campo">
            Liga
            <select name="liga" defaultValue={club.ligaId ?? ""}>
              <option value="">Sin liga</option>
              {listaLigas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
            </select>
          </label>
          <div className="dos">
            <label className="campo">Barrio<input type="text" name="barrio" maxLength={60} defaultValue={club.barrio} /></label>
            <label className="campo">Ciudad<input type="text" name="ciudad" maxLength={60} defaultValue={club.ciudad} /></label>
          </div>
          <label className="campo">
            Alias para transferencias
            <input type="text" name="alias" maxLength={40} defaultValue={club.alias} />
            <span className="ayuda">Es a donde transfiere la gente. Si lo cambiás, queda anotado en el historial.</span>
          </label>
          <div className="dos">
            <label className="campo">Titular de la cuenta<input type="text" name="titular" maxLength={100} defaultValue={club.titular} /></label>
            <label className="campo">CUIT<input type="text" name="cuit" maxLength={13} defaultValue={club.cuit} /></label>
          </div>
        </Formulario>
      </section>

      <section className="columna">
        <h2 className="titulo">Escudo<span className="punto">.</span></h2>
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

      <section className="columna">
        <h2 className="titulo">{club.suspendido ? "Reactivar" : "Suspender"}<span className="punto">.</span></h2>
        <p className="parrafo">
          {club.suspendido
            ? "Está suspendida: no figura en el inicio, sus proyectos no reciben aportes y sus usuarios no pueden entrar al panel."
            : "Una entidad suspendida deja de figurar en el inicio, sus proyectos no reciben aportes y sus usuarios no pueden entrar al panel. No se borra nada y se puede reactivar."}
        </p>
        <form action={adminSuspenderClub}>
          <input type="hidden" name="club" value={club.id} />
          <input type="hidden" name="suspender" value={club.suspendido ? "0" : "1"} />
          <button className="boton secundario ancho">{club.suspendido ? "Reactivar la entidad" : "Suspender la entidad"}</button>
        </form>
      </section>
    </>
  );
}
