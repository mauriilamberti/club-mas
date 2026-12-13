"use client";

import { useEffect, useState } from "react";
import { Escena } from "./escenas";

/**
 * Animación de entrada: al abrir la página el porcentaje cuenta desde cero,
 * la barra se llena y el dibujo se enciende, todo junto en 1,3 segundos.
 * Devuelve t, que va de 0 a 1. Respeta "reducir movimiento".
 */
export function useEncendido(duracion = 1300) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cuadro = 0;
    // Si se está viendo la animación de entrada, espera a que termine.
    const hasta = (window as { __entradaHasta?: number }).__entradaHasta ?? 0;
    const inicio = Math.max(performance.now(), hasta);
    const paso = (ahora: number) => {
      const x = sinMovimiento ? 1 : Math.max(0, Math.min(1, (ahora - inicio) / duracion));
      setT(1 - Math.pow(1 - x, 3));
      if (x < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [duracion]);
  return t;
}

/** Barra de diez tramos. pct va de 0 a 100. */
export function Barra({ pct, clase = "" }: { pct: number; clase?: string }) {
  const t = useEncendido();
  const llenos = Math.round(((pct * t) / 100) * 10);
  return (
    <span className={`barra ${clase}`} aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={i < llenos ? "lleno" : undefined} />
      ))}
    </span>
  );
}

export function Porcentaje({ pct }: { pct: number }) {
  const t = useEncendido();
  return (
    <span className="gigante" aria-label={`${pct} por ciento`}>
      {Math.round(pct * t)}
      <small>%</small>
    </span>
  );
}

export function EscenaViva({ escena, pct }: { escena: string; pct: number }) {
  const t = useEncendido();
  return <Escena escena={escena} v={(pct / 100) * t} />;
}
