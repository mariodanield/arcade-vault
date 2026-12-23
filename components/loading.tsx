/** Relleno de <Suspense> mientras llegan los datos. */
export function Loading() {
  return (
    <div className="load-state" role="status">
      <div className="load-title">
        CARGANDO<span className="blink">_</span>
      </div>
    </div>
  );
}
