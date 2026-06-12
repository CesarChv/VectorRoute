import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ROUTE_COLORS } from "../lib/geo.js";
import { fmt } from "./CoordReadout.jsx";

/** Nombre localizado de una opción de ruta a partir de su rank. */
export function useRouteName() {
  const { t } = useTranslation();
  return (rank) =>
    rank === 0 ? t("routes.recommended") : t("routes.alternative", { n: rank });
}

/** Resultados del cálculo: distancia, duración y coordenadas de cada ruta. */
export default function RouteList({ routes, activeRoute, onSelect, onExport }) {
  const { t } = useTranslation();
  const routeName = useRouteName();
  const [expanded, setExpanded] = useState(null);

  if (routes.length === 0) return null;

  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>
          {t("routes.title")} <span className="count">{routes.length}</span>
        </h3>
        <button
          className="link"
          data-tip={t("routes.exportTip")}
          onClick={() => onExport("all")}
        >
          {t("routes.export")}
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
                    <span className="route-name">{routeName(rt.rank)}</span>
                    <span className="route-dur mono">
                      {Math.round(rt.durationMinutes)} {t("routes.min")}
                    </span>
                  </div>
                  <div className="route-meta mono mut">
                    {rt.distanceKm.toFixed(2)} km
                    {rt.majorRoadFraction > 0 &&
                      ` · ${t("routes.fastRoads", { pct: Math.round(rt.majorRoadFraction * 100) })}`}
                  </div>
                </div>
              </button>
              <button
                className="route-exp"
                onClick={() => setExpanded(open ? null : i)}
                aria-label={t("routes.showCoords")}
              >
                {open ? t("routes.hideCoords") : t("routes.showCoords")} {open ? "▴" : "▾"}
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
                    {t("routes.exportOne")}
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
