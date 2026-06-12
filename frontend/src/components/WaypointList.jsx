import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();

  const roleFor = (index, total) => {
    if (index === 0) return t("waypoints.origin");
    if (index === total - 1 && total > 1) return t("waypoints.destination");
    return t("waypoints.stop", { n: index });
  };

  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>
          {t("waypoints.title")} <span className="count">{waypoints.length}</span>
        </h3>
        {waypoints.length > 0 && (
          <button className="link danger" data-tip={t("waypoints.clearTip")} onClick={onClear}>
            {t("waypoints.clear")}
          </button>
        )}
      </div>
      {waypoints.length === 0 ? (
        <div className="empty">{t("waypoints.empty")}</div>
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
                  data-tip={t("waypoints.up")}
                  onClick={() => onReorder(i, i - 1)}
                  aria-label={t("waypoints.up")}
                >
                  ▲
                </button>
                <button
                  disabled={i === waypoints.length - 1}
                  data-tip={t("waypoints.down")}
                  onClick={() => onReorder(i, i + 1)}
                  aria-label={t("waypoints.down")}
                >
                  ▼
                </button>
                <button
                  className="x"
                  data-tip={t("waypoints.remove")}
                  onClick={() => onRemove(wp.id)}
                  aria-label={t("waypoints.remove")}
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
        data-tip={t("waypoints.calculateTip")}
        disabled={waypoints.length < 2 || calcState === "calc"}
        onClick={onCalculate}
      >
        {calcState === "calc" ? t("waypoints.calculating") : t("waypoints.calculate")}
      </button>
    </section>
  );
}
