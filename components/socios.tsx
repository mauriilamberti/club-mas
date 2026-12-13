import { nombreNivel } from "@/lib/config";
import { fechaCorta } from "@/lib/formato";
import type { Beneficio } from "@/lib/socios";

/** Un beneficio. "bloqueado" lo muestra apagado, con el nivel que hace falta. */
export function TarjetaBeneficio({ b, bloqueado = false }: { b: Beneficio; bloqueado?: boolean }) {
  return (
    <div className={`beneficio${bloqueado ? " bloqueado" : ""}`}>
      <p className="chico">{b.ofrece}</p>
      <p className="subtitulo">{b.titulo}</p>
      {b.detalle && <p className="parrafo">{b.detalle}</p>}
      <p className="chico">
        {bloqueado ? `Desde ${nombreNivel(b.nivelMinimo)}` : b.nivelMinimo > 1 ? `Para ${nombreNivel(b.nivelMinimo)} en adelante` : "Para todos los socios"}
        {b.vence ? ` · hasta el ${fechaCorta(b.vence)}` : ""}
      </p>
    </div>
  );
}

/** El signo + repetido según el nivel: +, ++, +++. */
export function Mases({ nivel }: { nivel: number }) {
  return (
    <span className="mases" aria-hidden>
      {Array.from({ length: nivel }, (_, i) => (
        <svg key={i} viewBox="0 0 36 36" width="18" height="18">
          <path d="M12 0h12v12h12v12H24v12H12V24H0V12h12z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}
