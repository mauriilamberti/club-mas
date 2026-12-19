import Link from "next/link";
import { Logo } from "@/components/piezas";

export const metadata = { title: "No encontramos esa página", robots: { index: false } };

export default function NoEncontrado() {
  return (
    <div className="pagina">
      <header className="cabecera"><Logo /></header>
      <div className="angosta columna cuerpo" style={{ paddingTop: 40 }}>
        <h1 className="titulo">No encontramos esa página<span className="punto">.</span></h1>
        <p className="parrafo">Puede que el link esté mal o que el proyecto ya no esté publicado.</p>
        <Link href="/" className="boton">Ver proyectos</Link>
      </div>
    </div>
  );
}
