import { useState } from "react";
import { ROUTE_COLORS } from "../lib/geo.js";
import { fmt } from "./CoordReadout.jsx";

/** Resultados del cálculo: distancia, duración y coordenadas de cada ruta. */
export default function RouteList({ routes, activeRoute, onSelect, onExport }) {
  const [expanded, setExpanded] = useState(null);

  if (routes.length === 0) return null;

  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>
          Rutas <span className="count">{routes.length}</span>
        </h3>
        <button
          className="link"
          data-tip="Descarga puntos y rutas en un archivo GeoJSON"
          onClick={() => onExport("all")}
        >
          Exportar
        </button>
      </div>
      <ul className="route-list">
        {routes.map((rt, i) => {
          const color = ROUTE_COLORS[i % ROUTE_COLORS.length];
          const open = expanded === i;
          return (
            <li key={i} className={"route " + (i === activeRoute ? "active" : "")}>
              <button className="route-main" onClick={() => onSelect(i)}>
                <span className="route-swatch" style={{ background: color }} />
                <div className="route-info">
                  <div className="route-top">
                    <span className="route-name">{rt.name}</span>
                    <span className="route-dur mono">{Math.round(rt.durationMinutes)} min</span>
                  </div>
                  <div className="route-meta mono mut">
                    {rt.distanceKm.toFixed(2)} km
                    {rt.majorRoadFraction > 0 &&
                      ` · ${Math.round(rt.majorRoadFraction * 100)}% vías rápidas`}
                  </div>
                </div>
              </button>
              <button
                className="route-exp"
                onClick={() => setExpanded(open ? null : i)}
                aria-label="Ver coordenadas"
              >
                {open ? "Ocultar coordenadas" : "Coordenadas"} {open ? "▴" : "▾"}
              </button>
              {open && (
                <div className="route-coords">
                  {rt.path.map((c, k) => (
                    <div key={k} className="rc-row mono">
                      <span className="rc-idx">{String(k + 1).padStart(2, "0")}</span>
                      <span>
                        {fmt(c.lat)}, {fmt(c.lng)}
                      </span>
                    </div>
                  ))}
                  <button className="link" onClick={() => onExport(i)}>
                    Exportar esta ruta (GeoJSON)
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
