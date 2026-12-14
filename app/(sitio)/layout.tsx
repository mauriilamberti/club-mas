import Link from "next/link";
import { Entrada, Logo } from "@/components/piezas";
import { miembroActual } from "@/lib/sesion";

export default async function SitioLayout({ children }: { children: React.ReactNode }) {
  const miembro = await miembroActual();
  return (
    <>
      <Entrada />
      <header className="pagina cabecera">
        <Logo />
        <nav className="menu">
          <Link href="/#proyectos" className="solo-escritorio">Proyectos</Link>
          <Link href="/#ligas" className="solo-escritorio">Ligas y clubes</Link>
          <Link href="/#deportistas" className="solo-escritorio">Deportistas</Link>
          <Link href="/como-funciona" className="solo-escritorio">Cómo funciona</Link>
          <Link href="/servicios" className="solo-escritorio">Servicios</Link>
          <Link href="/socios">Socios</Link>
          {miembro && <Link href={miembro.rol === "admin" ? "/admin" : "/panel"} className="azul">Mi panel</Link>}
        </nav>
      </header>
      <main className="pagina">{children}</main>
      <footer className="pagina">
        <div className="pie">
          <p>
            Cada proyecto tiene presupuesto revisado y se rinde con resumen de la compra y fotos. Club + cobra al
            club hasta 10% de lo recaudado.
          </p>
          <nav>
            <Link href="/como-funciona">Cómo funciona</Link>
            <Link href="/socios">Club + Socios</Link>
            <Link href="/servicios">Club + Servicios</Link>
            <Link href="/preguntas">Preguntas</Link>
            <Link href="/privacidad">Privacidad</Link>
            <Link href="/terminos">Términos</Link>
            <Link href="/ingresar">Soy de un club</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
