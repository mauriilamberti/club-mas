/** Se ve mientras carga una página: la barra del sitio, latiendo. */
export default function Cargando() {
  return (
    <div className="cargando" role="status" aria-label="Cargando">
      <span className="barra alta">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.08}s` }} />
        ))}
      </span>
    </div>
  );
}
