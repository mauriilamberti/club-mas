import { guardarDetalle, quitarImagen, subirImagenProyecto } from "@/app/acciones";
import { Formulario } from "@/components/formularios";
import { Escudo } from "@/components/piezas";
import { esDeportista } from "@/lib/config";
import { MAXIMO_IMAGENES_PROYECTO } from "@/lib/datos";
import type { Club, ImagenProyecto, Proyecto } from "@/lib/datos";

/** Campos del perfil público de una entidad. Los usan el panel del club y el de Club +. */
export function CamposPerfil({ club }: { club: Club }) {
  const depo = esDeportista(club.tipo);
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Escudo id={club.escudoId} nombre={club.nombre} clase="grande" />
        <label className="campo" style={{ flex: 1 }}>
          {depo ? "Foto o escudo" : "Escudo"}
          <input type="file" name="escudo" accept="image/png,image/jpeg,image/webp" />
          <span className="ayuda">PNG con fondo transparente si lo tienen. Hasta 4 MB.</span>
        </label>
      </div>
      <label className="campo">
        Foto de portada
        <input type="file" name="portada" accept="image/png,image/jpeg,image/webp" />
        <span className="ayuda">Una foto ancha de la cancha, la sede o el equipo. Va arriba del perfil. Hasta 4 MB.</span>
      </label>
      {club.portadaId && (
        <label className="casilla"><input type="checkbox" name="quitar_portada" /> Quitar la portada actual</label>
      )}
      <label className="campo">
        Frase corta
        <input type="text" name="lema" maxLength={80} defaultValue={club.lema} placeholder={depo ? "Ciclista de montaña de Tilcara" : "El club del barrio, desde 1962"} />
        <span className="ayuda">Se lee debajo del nombre.</span>
      </label>
      <div className="dos">
        <label className="campo">
          Color propio
          <input type="color" name="color" defaultValue={club.color || "#0b1628"} />
        </label>
        <label className="campo">
          {depo ? "Compite desde (año)" : "Año de fundación"}
          <input type="text" inputMode="numeric" name="fundacion" maxLength={4} defaultValue={club.fundacion} placeholder="1962" />
        </label>
      </div>
      <label className="casilla">
        <input type="checkbox" name="usar_color" defaultChecked={Boolean(club.color)} /> Usar ese color en el perfil (si no, va el azul marino de Club +)
      </label>
      <div className="dos">
        <label className="campo">Barrio<input type="text" name="barrio" maxLength={60} defaultValue={club.barrio} /></label>
        <label className="campo">Ciudad<input type="text" name="ciudad" maxLength={60} defaultValue={club.ciudad} /></label>
      </div>
      <label className="campo">
        {depo ? "Quién soy" : "Quiénes somos"}
        <textarea name="historia" rows={5} maxLength={1500} defaultValue={club.historia} placeholder="Cuándo nació, de qué barrio es, qué representa" />
      </label>
      <label className="campo">
        Qué buscamos
        <textarea name="objetivos" rows={3} maxLength={800} defaultValue={club.objetivos} placeholder="Los objetivos de este año y a dónde quieren llegar" />
      </label>
      <label className="campo">
        Qué ofrecemos
        <textarea name="ofrece" rows={3} maxLength={800} defaultValue={club.ofrece} placeholder="Qué le da el club al barrio y a quienes lo acompañan" />
      </label>
      <label className="campo">
        {depo ? "Resultados y calendario" : "Qué hacemos"}
        <textarea name="actividades" rows={3} maxLength={600} defaultValue={club.actividades} placeholder="Disciplinas, categorías y cuántos chicos y chicas entrenan" />
      </label>
      <label className="campo">
        {depo ? "Quién acompaña" : "Quién lo conduce"}
        <textarea name="conduccion" rows={2} maxLength={400} defaultValue={club.conduccion} placeholder="Presidente y comisión directiva, con nombre y cargo" />
      </label>
      <div className="dos">
        <label className="campo">Instagram<input type="text" name="instagram" maxLength={80} defaultValue={club.instagram} placeholder="clubgorriti" /></label>
        <label className="campo">Facebook<input type="text" name="facebook" maxLength={80} defaultValue={club.facebook} placeholder="clubgorriti" /></label>
      </div>
    </>
  );
}

/** Detalle completo del proyecto y sus imágenes (planos, fotos). Lo usan el panel del club y el de Club +. */
export function EditorDetalle({ p, imagenes }: { p: Proyecto; imagenes: ImagenProyecto[] }) {
  return (
    <>
      <Formulario accion={guardarDetalle} enviar="Guardar detalle">
        <input type="hidden" name="proyecto" value={p.id} />
        <label className="campo">
          El proyecto completo
          <textarea name="detalle" rows={9} maxLength={4000} defaultValue={p.detalle} placeholder="Qué problema hay hoy, qué se va a hacer, quién lo hace, en cuánto tiempo y por qué se dividió en etapas" />
          <span className="ayuda">Sin apuro: acá va todo lo que alguien querría saber antes de aportar. Dejá una línea en blanco entre párrafos.</span>
        </label>
        <label className="campo">
          A quiénes beneficia
          <textarea name="beneficia" rows={3} maxLength={600} defaultValue={p.beneficia} placeholder="Cuántas personas, de qué categorías, y qué cambia para ellas" />
        </label>
      </Formulario>

      <div className="bloque">
        <h2 className="subtitulo">Planos e imágenes · {imagenes.length} de {MAXIMO_IMAGENES_PROYECTO}</h2>
        {imagenes.length === 0 && (
          <p className="parrafo">Si hay un plano del arquitecto, un render o fotos de cómo está hoy el lugar, subilos acá. Ayudan mucho a entender la obra.</p>
        )}
        <div className="fotos-club">
          {imagenes.map((f) => (
            <figure key={f.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/archivos/${f.archivoId}`} alt={f.pie} style={f.tipo === "plano" ? { objectFit: "contain", background: "#fff", border: "1px solid var(--linea)" } : undefined} />
              <figcaption style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span>{f.tipo === "plano" ? "Plano. " : ""}{f.pie}</span>
                <form action={quitarImagen}>
                  <input type="hidden" name="proyecto" value={p.id} />
                  <input type="hidden" name="id" value={f.id} />
                  <button className="boton-texto">Quitar</button>
                </form>
              </figcaption>
            </figure>
          ))}
        </div>
        {imagenes.length < MAXIMO_IMAGENES_PROYECTO && (
          <Formulario accion={subirImagenProyecto} enviar="Subir imagen" secundario>
            <input type="hidden" name="proyecto" value={p.id} />
            <label className="campo">
              Nueva imagen
              <input type="file" name="imagen" accept="image/png,image/jpeg,image/webp" required />
              <span className="ayuda">JPG o PNG, hasta 4 MB. Un plano en PDF hay que pasarlo a imagen (una captura sirve).</span>
            </label>
            <div className="dos">
              <label className="campo">
                Qué es
                <select name="tipo" defaultValue="foto">
                  <option value="foto">Foto o render</option>
                  <option value="plano">Plano o croquis</option>
                </select>
              </label>
              <label className="campo">
                Qué se ve (opcional)
                <input type="text" name="pie" maxLength={100} placeholder="Plano de la instalación eléctrica" />
              </label>
            </div>
          </Formulario>
        )}
      </div>
    </>
  );
}
