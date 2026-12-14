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

type Estado = "listo" | "preparando" | "compartido" | "descargado";

/**
 * Compartir el proyecto en historias y estados.
 * En el celular abre el menú de compartir del teléfono con la imagen ya hecha: la persona elige
 * Instagram, WhatsApp o Facebook y publica. Un sitio web no puede abrir directo la pantalla de
 * historias de una aplicación, así que ese toque lo da la persona.
 * En la compu, o si el teléfono no deja compartir imágenes, la descarga.
 */
export function CompartirHistorias({ imagen, enlace, mensaje, archivo }: Props) {
  const [puede, setPuede] = useState(false);
  const [estado, setEstado] = useState<Estado>("listo");
  const guardada = useRef<Promise<File> | null>(null);
  const caja = useRef<HTMLDivElement>(null);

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
    // La imagen se trae cuando los botones aparecen en pantalla, así el toque comparte al instante.
    const nodo = caja.current;
    if (!nodo || !("IntersectionObserver" in window)) return;
    const mirador = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) {
        traer().catch(() => {});
        mirador.disconnect();
      }
    });
    mirador.observe(nodo);
    return () => mirador.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagen]);

  const descargar = async () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await traer());
    a.download = archivo;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    setEstado("descargado");
  };

  const compartir = async () => {
    setEstado("preparando");
    // El link queda copiado: en Instagram se pega con el sticker de enlace.
    navigator.clipboard?.writeText(enlace).catch(() => {});
    try {
      const file = await traer();
      if (puede) {
        await navigator.share({ files: [file] });
        setEstado("compartido");
      } else {
        await descargar();
      }
    } catch (error) {
      // Si la persona cerró el menú no pasa nada; si el teléfono no pudo, se descarga.
      if ((error as Error)?.name === "AbortError") return setEstado("listo");
      try {
        await descargar();
      } catch {
        setEstado("listo");
      }
    }
  };

  const texto = encodeURIComponent(`${mensaje} ${enlace}`);
  return (
    <div className="compartir-redes" ref={caja}>
      <button type="button" className="boton ancho" onClick={compartir} disabled={estado === "preparando"}>
        {estado === "preparando" ? "Preparando la imagen" : puede ? "Compartir en historias" : "Descargar imagen para historias"}
      </button>
      <p className="chico" aria-live="polite">
        {estado === "compartido" || estado === "descargado"
          ? `${estado === "descargado" ? "Imagen descargada. " : ""}El link quedó copiado: en Instagram pegalo con el sticker de enlace.`
          : puede
            ? "Se abre con la imagen lista. Elegí Instagram, WhatsApp o Facebook y publicá."
            : "Una imagen vertical lista para historias de Instagram y Facebook o estados de WhatsApp."}
      </p>
      <div className="compartir">
        <a href={`https://wa.me/?text=${texto}`} target="_blank" rel="noopener" className="boton secundario">WhatsApp</a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(enlace)}`} target="_blank" rel="noopener" className="boton secundario">Facebook</a>
        <a href={`https://x.com/intent/post?text=${encodeURIComponent(mensaje)}&url=${encodeURIComponent(enlace)}`} target="_blank" rel="noopener" className="boton secundario">X</a>
        <CopiarLink enlace={enlace} />
      </div>
    </div>
  );
}

function CopiarLink({ enlace }: { enlace: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      className="boton secundario"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(enlace);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        } catch {}
      }}
    >
      {copiado ? "Copiado" : "Copiar link"}
    </button>
  );
}
