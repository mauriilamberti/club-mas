"use client";

import { useActionState, useState } from "react";
import type { Estado } from "@/app/acciones";

/** Formulario que muestra el error que devuelve la acción del servidor. */
export function Formulario({
  accion,
  children,
  enviar,
  clase = "columna",
  secundario = false,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  children: React.ReactNode;
  enviar: string;
  clase?: string;
  secundario?: boolean;
}) {
  const [estado, despachar, enviando] = useActionState<Estado, FormData>(accion, {});
  return (
    <form action={despachar} className={clase}>
      {/* Trampa para robots: una persona no la ve ni la completa. */}
      <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" aria-hidden="true" className="trampa" />
      {children}
      {estado.error && <p className="error" role="alert">{estado.error}</p>}
      <button type="submit" className={`boton ancho${secundario ? " secundario" : ""}`} disabled={enviando}>
        {enviando ? "Enviando..." : enviar}
      </button>
    </form>
  );
}

export function Copiar({ texto, etiqueta, clase = "boton secundario" }: { texto: string; etiqueta: string; clase?: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      className={clase}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        } catch {}
      }}
    >
      {copiado ? "Copiado" : etiqueta}
    </button>
  );
}
