import { mezclar } from "@/lib/formato";

/**
 * Dibujos de los proyectos. Cada uno recibe un solo dato, v (de 0 a 1: el avance
 * de la etapa), y con eso decide qué se ve: arranca apagado y toma color.
 *
 * Para sumar un dibujo: escribir una función como estas y agregarla a ESCENAS.
 */

const limitar = (x: number) => Math.max(0, Math.min(1, x));
const caja = { viewBox: "0 0 640 360", className: "escena", role: "img" } as const;

/** Cancha de noche: cuatro reflectores que se prenden de a uno. */
function Luces({ v }: { v: number }) {
  const postes = [90, 243, 397, 550];
  return (
    <svg {...caja} aria-label="Cancha que se ilumina a medida que avanza el proyecto">
      <defs>
        <linearGradient id="haz" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE27A" />
          <stop offset="1" stopColor="#FFE27A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill={mezclar("#2A2D33", "#0B1628", v)} />
      <rect y="252" width="640" height="108" fill={mezclar("#41454C", "#2FA35E", v)} />
      <g stroke="#fff" strokeOpacity="0.7" strokeWidth="2" fill="none">
        <path d="M51 306H589M320 252V360" />
        <ellipse cx="320" cy="306" rx="62" ry="20" />
      </g>
      {postes.map((x, i) => {
        const g = limitar((v - i * 0.25) / 0.25);
        return (
          <g key={x}>
            <polygon
              points={`${x},50 ${x + 78},360 ${x - 78},360`}
              fill="url(#haz)"
              opacity={g * 0.85}
              className={g > 0 ? "late" : undefined}
            />
            <rect x={x - 1.5} y="50" width="3" height="202" fill="#8A93A3" />
            <rect x={x - 13} y="38" width="26" height="10" fill={g > 0.5 ? "#FFE27A" : "#6B7380"} />
          </g>
        );
      })}
    </svg>
  );
}

/** Cinco camisetas que pasan de gris a azul. */
function Camisetas({ v }: { v: number }) {
  return (
    <svg {...caja} aria-label="Camisetas que toman color a medida que avanza el proyecto">
      <rect width="640" height="360" fill="#EEF1F5" />
      {[0, 1, 2, 3, 4].map((i) => (
        <polygon
          key={i}
          transform={`translate(${32 + i * 120}, 132)`}
          points="19,0 36,0 48,11 60,0 77,0 96,21 83,38 75,31 75,96 21,96 21,31 13,38 0,21"
          fill={mezclar("#C9CED6", "#0B74D1", limitar((v - i * 0.2) / 0.2))}
        />
      ))}
    </svg>
  );
}

/** Un arco al que se le va tejiendo la red. */
function Arco({ v }: { v: number }) {
  const verticales = Array.from({ length: 11 }, (_, i) => 195 + i * 25);
  const horizontales = Array.from({ length: 7 }, (_, i) => 115 + i * 25);
  const total = verticales.length + horizontales.length;
  const visibles = Math.round(limitar(v) * total);
  return (
    <svg {...caja} aria-label="Arco al que se le completa la red a medida que avanza el proyecto">
      <rect width="640" height="360" fill={mezclar("#E4E7EC", "#E7F1FC", v)} />
      <rect y="290" width="640" height="70" fill={mezclar("#C9CED6", "#2FA35E", v)} />
      <g stroke="#0B74D1" strokeWidth="2">
        {verticales.map((x, i) => (i < visibles ? <path key={x} d={`M${x} 90V290`} /> : null))}
        {horizontales.map((y, i) =>
          i + verticales.length < visibles ? <path key={y} d={`M170 ${y}H470`} /> : null,
        )}
      </g>
      <path
        d="M170 290V90H470V290"
        fill="none"
        stroke={mezclar("#8A93A3", "#0B1628", v)}
        strokeWidth="10"
        strokeLinecap="square"
      />
      <circle cx="530" cy="276" r="14" fill="#fff" stroke={mezclar("#8A93A3", "#0B1628", v)} strokeWidth="4" />
    </svg>
  );
}

/** Dibujo por defecto mientras se diseña el propio: el "+" que se llena de azul. */
function Generica({ v }: { v: number }) {
  const mas = "M270 60h100v70h70v100h-70v70H270v-70h-70V130h70z";
  const alto = 240 * limitar(v);
  return (
    <svg {...caja} aria-label="Signo más que se llena de color a medida que avanza el proyecto">
      <defs>
        <clipPath id="lleno">
          <rect x="0" y={300 - alto} width="640" height={alto} />
        </clipPath>
      </defs>
      <rect width="640" height="360" fill="#EEF1F5" />
      <path d={mas} fill="#C9CED6" />
      <path d={mas} fill="#0B74D1" clipPath="url(#lleno)" />
    </svg>
  );
}

export const ESCENAS = {
  luces: { nombre: "Cancha con luces", Dibujo: Luces, pie: "La cancha se enciende a medida que se completa la etapa." },
  camisetas: { nombre: "Camisetas", Dibujo: Camisetas, pie: "Cada camiseta toma color a medida que se completa la etapa." },
  arco: { nombre: "Arco y red", Dibujo: Arco, pie: "La red se teje a medida que se completa la etapa." },
  generica: { nombre: "Signo + (genérico)", Dibujo: Generica, pie: "El dibujo toma color a medida que se completa la etapa." },
} as const;

export type NombreEscena = keyof typeof ESCENAS;

export function escenaDe(nombre: string) {
  return ESCENAS[(nombre in ESCENAS ? nombre : "generica") as NombreEscena];
}

export function Escena({ escena, v }: { escena: string; v: number }) {
  const { Dibujo } = escenaDe(escena);
  return <Dibujo v={v} />;
}
