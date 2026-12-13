/** Se ve mientras carga una página: el "+" del logo girando. Aparece solo si la carga tarda. */
export default function Cargando() {
  return (
    <div className="cargando" role="status" aria-label="Cargando">
      <svg viewBox="0 0 36 36" width="44" height="44" aria-hidden="true">
        <path d="M12 0h12v12h12v12H24v12H12V24H0V12h12z" />
      </svg>
    </div>
  );
}
