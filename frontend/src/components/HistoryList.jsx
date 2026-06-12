import { useEffect, useState } from "react";
import { deleteRoute, fetchRouteDetail, fetchRouteHistory } from "../api/endpoints.js";
import { useAuth } from "../context/AuthContext.jsx";

/** Historial de cálculos del usuario autenticado, con recarga y borrado. */
export default function HistoryList({ refreshKey, onLoadRoute, onError }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    let cancelled = false;
    fetchRouteHistory()
      .then((data) => !cancelled && setItems(data))
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, [user, refreshKey]);

  if (!user || items.length === 0) return null;

  const load = async (id) => {
    try {
      const detail = await fetchRouteDetail(id);
      onLoadRoute(detail);
    } catch (ex) {
      onError?.(ex.message);
    }
  };

  const remove = async (id) => {
    try {
      await deleteRoute(id);
      setItems((xs) => xs.filter((x) => x.id !== id));
    } catch (ex) {
      onError?.(ex.message);
    }
  };

  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>
          Historial <span className="count">{items.length}</span>
        </h3>
      </div>
      <ul className="hist-list">
        {items.map((it) => {
          const best = it.options[0];
          const from = it.waypoints[0];
          const to = it.waypoints[it.waypoints.length - 1];
          return (
            <li key={it.id} className="hist">
              <button
                className="hist-main"
                data-tip="Carga este cálculo en el mapa"
                onClick={() => load(it.id)}
              >
                <div className="wp-name">
                  {(from?.name || "Origen") + " → " + (to?.name || "Destino")}
                </div>
                <div className="wp-coord mut mono">
                  {best ? `${best.distanceKm.toFixed(2)} km · ${Math.round(best.durationMinutes)} min` : ""}
                  {" · "}
                  {new Date(it.createdAtUtc).toLocaleString()}
                </div>
              </button>
              <button
                className="x"
                data-tip="Eliminar del historial"
                onClick={() => remove(it.id)}
                aria-label="Eliminar del historial"
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
