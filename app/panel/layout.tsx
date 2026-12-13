import { accionSalir } from "@/app/acciones";
import { exigirClub } from "@/lib/sesion";
import { Logo } from "@/components/piezas";
import { NavPanel } from "@/components/panel";

export const metadata = { title: "Panel del club" };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const m = await exigirClub();
  return (
    <div className="pagina">
      <div className="panel-marco">
        <header className="cabecera" style={{ paddingLeft: 0, paddingRight: 0 }}>
          <Logo href="/panel" />
          <form action={accionSalir} className="menu">
            <span className="chico" style={{ textAlign: "right" }}>{m.clubNombre}<br />{m.nombre}</span>
            <button type="submit" className="boton-texto">Salir</button>
          </form>
        </header>
        <div className="panel-cuerpo">
        <NavPanel
          enlaces={[
            ["/panel", "Resumen"],
            ["/panel/aportes", "Aportes"],
            ["/panel/proyecto", "Proyecto"],
            ["/panel/rendir", "Rendir"],
            ["/panel/compartir", "Compartir"],
            ["/panel/club", "Club"],
            ["/panel/beneficios", "Beneficios"],
          ]}
        />
        <main className="columna cuerpo entra">{children}</main>
        </div>
      </div>
    </div>
  );
}
