"use client";

import { useRef, useState } from "react";

export type ImagenGaleria = { id: number; archivoId: string; pie: string; tipo?: "foto" | "plano" };

/** Miniaturas que se abren en grande. Los planos se muestran enteros, sin recortar. */
export function Galeria({ imagenes, nombre }: { imagenes: ImagenGaleria[]; nombre: string }) {
  const visor = useRef<HTMLDialogElement>(null);
  const [actual, setActual] = useState<number | null>(null);
  const abrir = (i: number) => {
    setActual(i);
    visor.current?.showModal();
  };
  const mover = (paso: number) => setActual((i) => (i === null ? i : (i + paso + imagenes.length) % imagenes.length));
  const img = actual === null ? null : imagenes[actual];

  return (
    <>
      <div className="galeria">
        {imagenes.map((f, i) => (
          <figure key={f.id}>
            <button type="button" className={f.tipo === "plano" ? "plano" : undefined} onClick={() => abrir(i)} aria-label={`Ver en grande: ${f.pie || nombre}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/archivos/${f.archivoId}`} alt={f.pie || nombre} loading="lazy" />
              {f.tipo === "plano" && <span className="galeria-marca">Plano</span>}
            </button>
            {f.pie && <figcaption>{f.pie}</figcaption>}
          </figure>
        ))}
      </div>
      <dialog
        ref={visor}
        className="visor"
        aria-label="Imagen en grande"
        onClose={() => setActual(null)}
        onClick={(e) => e.target === visor.current && visor.current?.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") mover(1);
          if (e.key === "ArrowLeft") mover(-1);
        }}
      >
        {img && (
          <div className="visor-cuerpo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/archivos/${img.archivoId}`} alt={img.pie || nombre} />
            <div className="visor-pie">
              <span>{img.pie}</span>
              <span className="visor-botones">
                {imagenes.length > 1 && (
                  <>
                    <button type="button" onClick={() => mover(-1)} aria-label="Anterior">‹</button>
                    <span>{actual! + 1} de {imagenes.length}</span>
                    <button type="button" onClick={() => mover(1)} aria-label="Siguiente">›</button>
                  </>
                )}
                <button type="button" onClick={() => visor.current?.close()} aria-label="Cerrar">×</button>
              </span>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

/** Texto largo en párrafos. Si es muy largo muestra el comienzo y un botón para leer todo. */
export function TextoLargo({ texto, corte = 360 }: { texto: string; corte?: number }) {
  const [todo, setTodo] = useState(false);
  const parrafos = texto.split(/\n\s*\n|\n/).map((t) => t.trim()).filter(Boolean);
  const largo = texto.length > corte && parrafos.length > 1;
  const visibles = largo && !todo ? parrafos.slice(0, 1) : parrafos;
  return (
    <div className="texto-largo">
      {visibles.map((t, i) => (
        <p key={i} className="parrafo">{t}</p>
      ))}
      {largo && (
        <button type="button" className="boton-texto" onClick={() => setTodo(!todo)} aria-expanded={todo}>
          {todo ? "Mostrar menos" : "Leer todo"}
        </button>
      )}
    </div>
  );
}
