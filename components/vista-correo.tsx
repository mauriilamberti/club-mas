/** Muestra un correo con su diseño, aislado del resto de la página. */
export function VistaCorreo({ html, titulo }: { html: string; titulo: string }) {
  return <iframe className="vista-correo" srcDoc={html} sandbox="" loading="lazy" title={titulo} />;
}
