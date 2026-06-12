import { decToDMS } from "../lib/geo.js";

export function fmt(n, d = 5) {
  return Number(n).toFixed(d);
}

/** Muestra una coordenada en decimal o GMS según el formato activo. */
export default function CoordReadout({ lat, lng, format }) {
  if (format === "dms") {
    return (
      <span className="mono">
        {decToDMS(lat, true)} · {decToDMS(lng, false)}
      </span>
    );
  }
  return (
    <span className="mono">
      {fmt(lat)}, {fmt(lng)}
    </span>
  );
}
