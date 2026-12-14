import { accionSalir } from "@/app/acciones";
import { exigirAdmin } from "@/lib/sesion";
import { Logo } from "@/components/piezas";
import { NavPanel } from "@/components/panel";

export const metadata = { title: "Equipo Club +" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const m = await exigirAdmin();
  return (
    <div className="pagina">
      <header className="cabecera" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <Logo href="/admin" />
        <form action={accionSalir} className="menu">
          <span className="chico">{m.nombre}</span>
          <button type="submit" className="boton-texto">Salir</button>
        </form>
      </header>
      <NavPanel
        enlaces={[
          ["/admin", "Tablero"],
          ["/admin/proyectos", "Proyectos"],
          ["/admin/aportes", "Aportes"],
          ["/admin/clubes", "Clubes"],
          ["/admin/comisiones", "Comisiones"],
          ["/admin/empresas", "Empresas"],
          ["/admin/servicios", "Servicios"],
          ["/admin/socios", "Socios"],
          ["/admin/equipo", "Equipo"],
          ["/admin/datos", "Datos"],
          ["/admin/historial", "Historial"],
          ["/admin/correos", "Correos"],
        ]}
      />
      <main className="columna cuerpo entra" style={{ gap: 32 }}>{children}</main>
    </div>
  );
}
