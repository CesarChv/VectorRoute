import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { deleteRoute, fetchRouteDetail, fetchRouteHistory } from "../api/endpoints.js";
import { useAuth } from "../context/AuthContext.jsx";

/** Historial de cálculos del usuario autenticado, con recarga y borrado. */
export default function HistoryList({ refreshKey, onLoadRoute, onError }) {
  const { t, i18n } = useTranslation();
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
      onError?.(t(`errors.${ex.code}`, { defaultValue: ex.message }));
    }
  };

  const remove = async (id) => {
    try {
      await deleteRoute(id);
      setItems((xs) => xs.filter((x) => x.id !== id));
    } catch (ex) {
      onError?.(t(`errors.${ex.code}`, { defaultValue: ex.message }));
    }
  };

  const locale = i18n.language.startsWith("en") ? "en-US" : "es-ES";

  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>
          {t("history.title")} <span className="count">{items.length}</span>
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
                data-tip={t("history.loadTip")}
                onClick={() => load(it.id)}
              >
                <div className="wp-name">
                  {(from?.name || t("waypoints.origin")) +
                    " → " +
                    (to?.name || t("waypoints.destination"))}
                </div>
                <div className="wp-coord mut mono">
                  {best
                    ? `${best.distanceKm.toFixed(2)} km · ${Math.round(best.durationMinutes)} ${t("routes.min")}`
                    : ""}
                  {" · "}
                  {new Date(it.createdAtUtc).toLocaleString(locale)}
                </div>
              </button>
              <button
                className="x"
                data-tip={t("history.deleteTip")}
                onClick={() => remove(it.id)}
                aria-label={t("history.deleteTip")}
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
