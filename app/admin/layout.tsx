import { accionSalir } from "@/app/acciones";
import { pendientesMenu } from "@/lib/datos";
import { exigirAdmin } from "@/lib/sesion";
import { MenuAdmin } from "@/components/menu-admin";

export const metadata = { title: "Equipo Club +" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const m = await exigirAdmin();
  // Si la base no responde, el menú se muestra igual, sin los números.
  const pendientes = await pendientesMenu().catch((error) => {
    console.error("Menú del equipo: no cargaron los pendientes:", error);
    return { revisiones: 0, alias: 0, propuestas: 0, consultas: 0 };
  });
  return (
    <div className="adm">
      <MenuAdmin
        pendientes={pendientes}
        pie={
          <>
            <a href="/" target="_blank" rel="noreferrer" className="adm-ver-sitio">
              Ver el sitio
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                <path d="M8 4H4v12h12v-4M11 3h6v6M17 3l-8 8" />
              </svg>
            </a>
            <form action={accionSalir} className="adm-usuario">
              <span className="adm-inicial" aria-hidden="true">{m.nombre.trim().charAt(0).toUpperCase()}</span>
              <span className="adm-nombre">{m.nombre}</span>
              <button type="submit" className="adm-salir">Salir</button>
            </form>
          </>
        }
      />
      <main className="adm-contenido">
        <div className="columna entra" style={{ gap: 32 }}>{children}</div>
      </main>
    </div>
  );
}
