"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Lo que espera una acción del equipo: se muestra como número al lado de la sección. */
export interface PendientesMenu {
  revisiones: number;
  alias: number;
  propuestas: number;
  consultas: number;
}

type Icono = keyof typeof ICONOS;
type Enlace = { href: string; etiqueta: string; icono: Icono; pendiente?: keyof PendientesMenu; aviso?: string };

const GRUPOS: { titulo: string | null; enlaces: Enlace[] }[] = [
  {
    titulo: null,
    enlaces: [{ href: "/admin", etiqueta: "Tablero", icono: "tablero", pendiente: "revisiones", aviso: "por revisar" }],
  },
  {
    titulo: "Operación",
    enlaces: [
      { href: "/admin/proyectos", etiqueta: "Proyectos", icono: "proyectos" },
      { href: "/admin/aportes", etiqueta: "Aportes", icono: "aportes" },
      { href: "/admin/clubes", etiqueta: "Clubes", icono: "clubes", pendiente: "alias", aviso: "cambios de alias por aprobar" },
      { href: "/admin/comisiones", etiqueta: "Comisiones", icono: "comisiones" },
    ],
  },
  {
    titulo: "Comunidad",
    enlaces: [
      { href: "/admin/empresas", etiqueta: "Empresas", icono: "empresas", pendiente: "propuestas", aviso: "propuestas sin contactar" },
      { href: "/admin/servicios", etiqueta: "Servicios", icono: "servicios", pendiente: "consultas", aviso: "consultas sin contactar" },
      { href: "/admin/socios", etiqueta: "Socios", icono: "socios" },
    ],
  },
  {
    titulo: "Sistema",
    enlaces: [
      { href: "/admin/correos", etiqueta: "Correos", icono: "correos" },
      { href: "/admin/equipo", etiqueta: "Equipo", icono: "equipo" },
      { href: "/admin/datos", etiqueta: "Datos", icono: "datos" },
      { href: "/admin/historial", etiqueta: "Historial", icono: "historial" },
      { href: "/admin/lanzamiento", etiqueta: "Lanzamiento", icono: "lanzamiento" },
    ],
  },
];

const ICONOS = {
  lanzamiento: <path d="M4 10l3.5 3.5L16 5M3 17h14" />,
  tablero: <path d="M3 3h6v8H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 13h6v4H3z" />,
  proyectos: <path d="M4 17V3M4 4h10l-2 3 2 3H4" />,
  aportes: <path d="M10 2v16M14 5.5H8.2a2.3 2.3 0 0 0 0 4.5h3.6a2.3 2.3 0 0 1 0 4.5H6" />,
  clubes: <path d="M10 2l7 2.5v5c0 4-3 7-7 8.5-4-1.5-7-4.5-7-8.500v-5z" />,
  comisiones: <path d="M5 15L15 5M6.5 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM13.5 15a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />,
  empresas: <path d="M3 17V6l7-3v14M10 8h7v9M2 17h16M6 8v0M6 11v0M6 14v0M13.5 11v0M13.5 14v0" />,
  servicios: <path d="M7 3h6M8 3v2h4V3M5 4H4v14h12V4h-1M7 10l2 2 4-4M7 15h6" />,
  socios: <path d="M10 2.500l2.3 4.7 5.2.800-3.7 3.6.900 5.200L10 14.300l-4.7 2.5.900-5.200L2.5 8l5.2-.800z" />,
  correos: <path d="M2.5 4.500h15v11h-15zM2.5 5l7.5 6 7.5-6" />,
  equipo: <path d="M7.5 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 17c0-3 2.5-5 5.5-5s5.5 2 5.5 5M13 3.200a3 3 0 0 1 0 5.600M15 12.300c1.8.700 3 2.4 3 4.7" />,
  datos: <path d="M3 5c0-1.4 3.1-2.5 7-2.500s7 1.1 7 2.5-3.1 2.5-7 2.500S3 6.4 3 5zM3 5v10c0 1.4 3.1 2.5 7 2.500s7-1.1 7-2.500V5M3 10c0 1.4 3.1 2.5 7 2.500s7-1.1 7-2.5" />,
  historial: <path d="M10 5.500V10l3 2M3 10a7 7 0 1 0 2.2-5.100M3 3.500V7h3.5" />,
};

function activo(ruta: string, href: string) {
  return ruta === href || (href !== "/admin" && ruta.startsWith(href + "/"));
}

/** Menú del panel del equipo: barra lateral fija en escritorio y cajón que se abre con un botón en el celular. */
export function MenuAdmin({ pendientes, pie }: { pendientes: PendientesMenu; pie: React.ReactNode }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const barra = useRef<HTMLElement>(null);
  const actual = GRUPOS.flatMap((g) => g.enlaces).find((e) => activo(ruta, e.href));

  useEffect(() => {
    if (!abierto) return;
    barra.current?.querySelector<HTMLElement>("a[aria-current], a")?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [abierto]);

  return (
    <>
      <div className="adm-arriba">
        <button ref={boton} type="button" className="adm-boton-menu" aria-expanded={abierto} aria-controls="adm-barra" onClick={() => setAbierto(true)}>
          <svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true">
            <path d="M3 5.500h14M3 10h14M3 14.500h14" />
          </svg>
          <span>Menú</span>
        </button>
        <span className="adm-seccion">{actual?.etiqueta ?? "Equipo"}</span>
        <Link href="/admin" className="logo adm-logo" aria-label="Club +, ir al tablero">
          club<span>+</span>
        </Link>
      </div>
      {abierto && <div className="adm-velo" onClick={() => setAbierto(false)} />}
      <aside id="adm-barra" ref={barra} className={abierto ? "adm-barra abierta" : "adm-barra"}>
        <div className="adm-marca">
          <Link href="/admin" className="logo adm-logo" aria-label="Club +, ir al tablero" onClick={() => setAbierto(false)}>
            club<span>+</span>
          </Link>
          <span className="adm-rol">Equipo</span>
          <button type="button" className="adm-cerrar" aria-label="Cerrar el menú" onClick={() => setAbierto(false)}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
        <nav className="adm-nav" aria-label="Secciones del panel">
          {GRUPOS.map((g) => (
            <div key={g.titulo ?? "inicio"} className="adm-grupo">
              {g.titulo && <p className="adm-grupo-titulo">{g.titulo}</p>}
              {g.enlaces.map((e) => {
                const n = e.pendiente ? pendientes[e.pendiente] : 0;
                return (
                  <Link key={e.href} href={e.href} aria-current={activo(ruta, e.href) ? "page" : undefined} onClick={() => setAbierto(false)}>
                    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                      {ICONOS[e.icono]}
                    </svg>
                    <span>{e.etiqueta}</span>
                    {n > 0 && (
                      <b className="adm-pendiente">
                        {n}
                        <span className="solo-lector"> {e.aviso}</span>
                      </b>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="adm-pie">{pie}</div>
      </aside>
    </>
  );
}
