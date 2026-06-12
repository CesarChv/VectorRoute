import { useTranslation } from "react-i18next";
import { decToDMS } from "../lib/geo.js";

export function fmt(n, d = 5) {
  return Number(n).toFixed(d);
}

/** Muestra una coordenada en decimal o GMS según el formato activo. */
export default function CoordReadout({ lat, lng, format }) {
  const { t } = useTranslation();
  if (format === "dms") {
    const west = t("geo.west");
    return (
      <span className="mono">
        {decToDMS(lat, true, west)} · {decToDMS(lng, false, west)}
      </span>
    );
  }
  return (
    <span className="mono">
      {fmt(lat)}, {fmt(lng)}
    </span>
  );
}
