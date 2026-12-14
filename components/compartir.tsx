"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  /** Dirección de la imagen vertical (1080×1920). */
  imagen: string;
  /** Link del proyecto. */
  enlace: string;
  /** Texto que acompaña al link. */
  mensaje: string;
  /** Nombre del archivo al compartir o descargar. */
  archivo: string;
};

type Red = "instagram" | "whatsapp" | "facebook";

const HISTORIAS: { red: Red; nombre: string; pasos: string }[] = [
  { red: "instagram", nombre: "Historia de Instagram", pasos: "Tocá Instagram y elegí Historia. Después pegá el link con el sticker de enlace." },
  { red: "whatsapp", nombre: "Estado de WhatsApp", pasos: "Tocá WhatsApp y elegí Mi estado. Podés pegar el link en el texto." },
  { red: "facebook", nombre: "Historia de Facebook", pasos: "Tocá Facebook y elegí Tu historia." },
];

/**
 * Botón "Compartir" que abre un cajón con las redes.
 * Las historias y los estados llevan la imagen vertical del proyecto: en el celular se abre el menú
 * de compartir del teléfono con la imagen lista (un sitio web no puede abrir directo la pantalla de
 * historias de una aplicación); en la compu se descarga. Los mensajes y publicaciones llevan el link,
 * que muestra solo la imagen del proyecto como vista previa.
 */
export function CompartirHistorias({ imagen, enlace, mensaje, archivo }: Props) {
  const cajon = useRef<HTMLDialogElement>(null);
  const guardada = useRef<Promise<File> | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [puede, setPuede] = useState(false);
  const [aviso, setAviso] = useState("");
  const [copiado, setCopiado] = useState(false);

  const traer = () => {
    guardada.current ??= fetch(imagen)
      .then((r) => {
        if (!r.ok) throw new Error("sin imagen");
        return r.blob();
      })
      .then((b) => new File([b], archivo, { type: "image/png" }))
      .catch((e) => {
        guardada.current = null;
        throw e;
      });
    return guardada.current;
  };

  useEffect(() => {
    const prueba = new File([new Uint8Array(1)], "a.png", { type: "image/png" });
    const tactil = window.matchMedia("(pointer: coarse)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depende del teléfono, se sabe recién en el navegador
    setPuede(tactil && typeof navigator.canShare === "function" && navigator.canShare({ files: [prueba] }));
  }, []);

  const abrir = () => {
    setAviso("");
    setAbierto(true);
    cajon.current?.showModal();
    // La imagen se trae al abrir, así el toque en una red comparte al instante.
    traer().catch(() => {});
  };
  const cerrar = () => cajon.current?.close();

  const descargar = async () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await traer());
    a.download = archivo;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  const historia = async (pasos: string) => {
    navigator.clipboard?.writeText(enlace).catch(() => {});
    try {
      if (puede) {
        setAviso(`Se abre el menú de tu teléfono. ${pasos}`);
        await navigator.share({ files: [await traer()] });
      } else {
        await descargar();
        setAviso("Imagen descargada y link copiado. Subila como historia desde la aplicación.");
      }
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      try {
        await descargar();
        setAviso("Tu teléfono no dejó compartirla directo: quedó descargada y el link copiado.");
      } catch {
        setAviso("No pudimos preparar la imagen. Probá de nuevo.");
      }
    }
  };

  const texto = encodeURIComponent(`${mensaje} ${enlace}`);
  return (
    <>
      <button type="button" className="boton secundario ancho" onClick={abrir}>
        Compartir
      </button>
      <dialog
        ref={cajon}
        className="cajon"
        aria-label="Compartir el proyecto"
        onClose={() => setAbierto(false)}
        onClick={(e) => e.target === cajon.current && cerrar()}
      >
        <div className="cajon-cuerpo">
          <div className="cajon-cabeza">
            <p className="subtitulo">Compartir</p>
            <button type="button" className="cajon-cerrar" onClick={cerrar} aria-label="Cerrar">
              ×
            </button>
          </div>

          <div className="cajon-historias">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {abierto && <img src={imagen} alt="Imagen del proyecto para historias" width={108} height={192} className="cajon-imagen" />}
            <div className="cajon-lista">
              <p className="rotulo">Con la imagen del proyecto</p>
              {HISTORIAS.map((h) => (
                <button key={h.red} type="button" className={`red ${h.red}`} onClick={() => historia(h.pasos)}>
                  {h.nombre}
                </button>
              ))}
            </div>
          </div>
          <p className="chico" aria-live="polite">
            {aviso ||
              (puede
                ? "Se abre el menú de tu teléfono con la imagen lista: elegís la aplicación y publicás."
                : "Desde la compu se descarga la imagen para subirla como historia. Desde el celular se comparte directo.")}
          </p>

          <p className="rotulo" style={{ marginTop: 6 }}>Con el link</p>
          <div className="cajon-links">
            <a href={`https://wa.me/?text=${texto}`} target="_blank" rel="noopener" className="red whatsapp">Mensaje de WhatsApp</a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(enlace)}`} target="_blank" rel="noopener" className="red facebook">Publicación de Facebook</a>
            <a href={`https://x.com/intent/post?text=${encodeURIComponent(mensaje)}&url=${encodeURIComponent(enlace)}`} target="_blank" rel="noopener" className="red x">Publicar en X</a>
            <button
              type="button"
              className="red neutro"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(enlace);
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 2000);
                } catch {}
              }}
            >
              {copiado ? "Link copiado" : "Copiar link"}
            </button>
          </div>
          <p className="chico">El link muestra solo la imagen del proyecto como vista previa.</p>
        </div>
      </dialog>
    </>
  );
}
