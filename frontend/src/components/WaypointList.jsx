import CoordReadout from "./CoordReadout.jsx";

export function waypointColor(index, total) {
  if (index === 0) return "#16A34A";
  if (index === total - 1 && total > 1) return "#111827";
  return "#2C5CFF";
}

export function waypointLabel(index, total) {
  if (index === 0) return "A";
  if (index === total - 1 && total > 1) return "B";
  return String.fromCharCode(65 + index);
}

function roleFor(index, total) {
  if (index === 0) return "Origen";
  if (index === total - 1 && total > 1) return "Destino";
  return `Parada ${index}`;
}

/** Lista ordenable de puntos de ruta con botón de cálculo. */
export default function WaypointList({
  waypoints,
  format,
  calcState,
  onRemove,
  onReorder,
  onClear,
  onCalculate,
}) {
  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>
          Puntos de ruta <span className="count">{waypoints.length}</span>
        </h3>
        {waypoints.length > 0 && (
          <button
            className="link danger"
            data-tip="Quita todos los puntos de la ruta"
            onClick={onClear}
          >
            Vaciar
          </button>
        )}
      </div>
      {waypoints.length === 0 ? (
        <div className="empty">
          Añade al menos un origen y un destino. Toca el mapa o introduce coordenadas.
        </div>
      ) : (
        <ul className="wp-list">
          {waypoints.map((wp, i) => (
            <li key={wp.id} className="wp">
              <span
                className="pin"
                style={{ background: waypointColor(i, waypoints.length) }}
              >
                {waypointLabel(i, waypoints.length)}
              </span>
              <div className="wp-body">
                <div className="wp-name">{wp.name || roleFor(i, waypoints.length)}</div>
                <div className="wp-coord mut">
                  <CoordReadout lat={wp.lat} lng={wp.lng} format={format} />
                </div>
              </div>
              <div className="wp-tools">
                <button
                  disabled={i === 0}
                  data-tip="Subir en el orden"
                  onClick={() => onReorder(i, i - 1)}
                  aria-label="Subir"
                >
                  ▲
                </button>
                <button
                  disabled={i === waypoints.length - 1}
                  data-tip="Bajar en el orden"
                  onClick={() => onReorder(i, i + 1)}
                  aria-label="Bajar"
                >
                  ▼
                </button>
                <button
                  className="x"
                  data-tip="Eliminar punto"
                  onClick={() => onRemove(wp.id)}
                  aria-label="Eliminar"
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button
        className="btn-primary"
        data-tip="Calcula hasta 3 rutas pasando por los puntos en orden"
        disabled={waypoints.length < 2 || calcState === "calc"}
        onClick={onCalculate}
      >
        {calcState === "calc" ? "Calculando…" : "Calcular rutas"}
      </button>
    </section>
  );
}
