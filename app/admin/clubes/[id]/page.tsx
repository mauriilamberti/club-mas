import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGuardarPerfil, adminQuitarFoto, adminSubirFoto } from "@/app/acciones";
import { CamposPerfil } from "@/components/editores";
import { adminEditarClub, adminEditarDeportista, adminSuspenderClub } from "@/app/acciones-control";
import { esDeportista, TIPOS_ENTIDAD } from "@/lib/config";
import { MAXIMO_FOTOS_CLUB, clubPorId, fotosDeClub, ligas } from "@/lib/datos";
import { Formulario } from "@/components/formularios";
import { AcuerdoFirmado, PedidoDeAlias } from "@/components/tramites";
import { acuerdoDeClub, cambioPendiente } from "@/lib/tramites";

const AVISOS: Record<string, string> = {
  escudo: "Listo: el escudo quedó cargado. Ya se ve en todo el sitio.",
  ficha: "Listo: la ficha quedó guardada.",
  deportista: "Listo: los datos quedaron guardados.",
  suspendido: "La entidad quedó suspendida: sus proyectos no reciben aportes y sus usuarios no pueden entrar.",
  reactivado: "La entidad volvió a estar activa.",
  perfil: "Listo: el perfil quedó guardado. Ya se ve en el sitio.",
  foto: "Listo: la foto quedó cargada en la sección del club.",
  alias: "Listo: la cuenta para transferencias cambió y le avisamos a la entidad.",
  "alias-no": "El pedido quedó rechazado y le avisamos a la entidad. La cuenta no cambió.",
  acuerdo: "Listo: el acuerdo quedó cargado.",
  "acuerdo-no": "El acuerdo se quitó.",
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> };

export default async function IdentidadClub({ params, searchParams }: Props) {
  const club = await clubPorId(Number((await params).id) || 0);
  if (!club) notFound();
  const [fotos, listaLigas, cambio, acuerdo] = await Promise.all([fotosDeClub(club.id), ligas(), cambioPendiente(club.id), acuerdoDeClub(club.id)]);
  const aviso = AVISOS[(await searchParams).ok ?? ""];

  return (
    <>
      {aviso && <p className="nota fuerte">{aviso}</p>}
      {cambio && <PedidoDeAlias cambio={cambio} />}
      <section className="columna">
        <div>
          <p className="chico"><Link href="/admin/clubes" className="enlace">Clubes</Link> · {club.nombre}</p>
          <h1 className="titulo" style={{ marginTop: 6 }}>{club.nombre}<span className="punto">.</span></h1>
          <p className="parrafo" style={{ marginTop: 6 }}>
            {club.suspendido ? <b className="azul">Suspendida. </b> : null}
            Lo que cargues acá se ve en el inicio, en la página del club y en sus proyectos.{" "}
            <Link href={`/clubes/${club.slug}`} className="enlace">Ver cómo queda</Link>
          </p>
        </div>
        {/* La clave hace que el formulario se rearme si la cuenta cambió al aprobar un pedido: si no, quedaría el alias viejo en el campo. */}
        <Formulario key={`${club.alias}|${club.titular}|${club.cuit}`} accion={adminEditarClub} enviar="Guardar ficha">
          <input type="hidden" name="club" value={club.id} />
          <label className="campo">Nombre<input type="text" name="nombre" required maxLength={80} defaultValue={club.nombre} /></label>
          <label className="campo">
            Liga
            <select name="liga" defaultValue={club.ligaId ?? ""}>
              <option value="">Sin liga</option>
              {listaLigas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
            </select>
          </label>
          <input type="hidden" name="barrio" value={club.barrio} />
          <input type="hidden" name="ciudad" value={club.ciudad} />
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

      <AcuerdoFirmado clubId={club.id} acuerdoId={acuerdo?.acuerdo_id ?? null} fecha={acuerdo?.acuerdo_fecha ?? null} />

      <section className="columna">
        <h2 className="titulo">Tipo de entidad<span className="punto">.</span></h2>
        <p className="parrafo">
          {esDeportista(club.tipo)
            ? "Es un deportista independiente. Para publicarle un proyecto tiene que tener la identidad verificada y el aval de una federación, asociación, club o escuela que lo conozca."
            : "Es un club. Si en realidad es una persona o una pareja que compite por su cuenta, cambialo acá."}
        </p>
        <Formulario accion={adminEditarDeportista} enviar="Guardar" secundario>
          <input type="hidden" name="club" value={club.id} />
          <div className="dos">
            <label className="campo">
              Qué es
              <select name="tipo" defaultValue={club.tipo}>
                {Object.entries(TIPOS_ENTIDAD).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
              </select>
            </label>
            <label className="campo">Disciplina<input type="text" name="disciplina" maxLength={60} defaultValue={club.disciplina} placeholder="Ciclismo de montaña" /></label>
          </div>
          <div className="dos">
            <label className="campo">
              Quién lo avala
              <input type="text" name="aval_entidad" maxLength={100} defaultValue={club.avalEntidad} placeholder="Federación Jujeña de..." />
              <span className="ayuda">Se muestra en su página y en sus proyectos.</span>
            </label>
            <label className="campo">
              Contacto del aval (no se publica)
              <input type="text" name="aval_contacto" maxLength={120} defaultValue={club.avalContacto} placeholder="Nombre, cargo y teléfono" />
            </label>
          </div>
          <label className="casilla">
            <input type="checkbox" name="identidad" defaultChecked={club.identidadVerificada} /> Vi el DNI de cada integrante y coincide con el titular de la cuenta
          </label>
          <label className="casilla"><input type="checkbox" name="menor" defaultChecked={club.menor} /> Hay un menor de edad</label>
          <label className="campo">
            Tutor a cargo (si hay un menor)
            <input type="text" name="tutor" maxLength={120} defaultValue={club.tutor} placeholder="Nombre, apellido y DNI" />
            <span className="ayuda">La cuenta donde entra la plata tiene que estar a nombre del tutor. No se publica.</span>
          </label>
        </Formulario>
      </section>

      <section className="columna">
        <h2 className="titulo">Perfil público<span className="punto">.</span></h2>
        <p className="parrafo">Escudo, portada, color y textos que se ven en el perfil. La entidad también los puede cargar desde su panel.</p>
        <Formulario accion={adminGuardarPerfil} enviar="Guardar perfil">
          <input type="hidden" name="club" value={club.id} />
          <CamposPerfil club={club} />
        </Formulario>
      </section>

      <section className="columna">
        <h2 className="titulo">Fotos<span className="punto">.</span></h2>
        <p className="chico">{fotos.length} de {MAXIMO_FOTOS_CLUB}. Se ven en el perfil de la entidad.</p>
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
