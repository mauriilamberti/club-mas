import Link from "next/link";
import { guardarClub, publicarNota, quitarFoto, subirFotoClub } from "@/app/acciones";
import { MAXIMO_FOTOS_CLUB, clubPorId, fotosDeClub, notasDeClub } from "@/lib/datos";
import { fechaLarga } from "@/lib/formato";
import { exigirClub } from "@/lib/sesion";
import { Formulario } from "@/components/formularios";
import { CamposPerfil } from "@/components/editores";
import { CuentaTransferencias } from "@/components/tramites";
import { CuentaMercadoPago } from "@/components/mercadopago";
import { cambioPendiente, ultimoCambioResuelto } from "@/lib/tramites";

/** Identidad del club: lo que se ve en su sección del sitio. */
export default async function PanelClub({ searchParams }: { searchParams: Promise<{ guardado?: string; mp?: string }> }) {
  const m = await exigirClub();
  const club = (await clubPorId(m.clubId))!;
  const [fotos, notas, pendiente, ultimo] = await Promise.all([fotosDeClub(club.id), notasDeClub(club.id), cambioPendiente(club.id), ultimoCambioResuelto(club.id)]);
  const { guardado, mp } = await searchParams;

  return (
    <>
      <div>
        <h1 className="titulo">Tu perfil<span className="punto">.</span></h1>
        <p className="parrafo" style={{ marginTop: 6 }}>
          Esto es lo que la gente ve cuando entra a tu perfil.{" "}
          <Link href={`/clubes/${club.slug}`} className="enlace">Ver cómo queda</Link>
        </p>
      </div>
      {guardado && (
        <p className="nota fuerte">
          {guardado === "alias" ? "Pedido enviado. Club + lo revisa y te avisa por correo." : "Guardado. Ya se ve en el sitio."}
        </p>
      )}

      <Formulario accion={guardarClub} enviar="Guardar">
        <CamposPerfil club={club} />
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

      <CuentaMercadoPago clubId={club.id} aviso={mp} />

      <CuentaTransferencias club={club} pendiente={pendiente} ultimo={ultimo} />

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
