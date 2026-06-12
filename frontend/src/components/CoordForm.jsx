import { useState } from "react";
import { decToDMS, parseCoordinate } from "../lib/geo.js";

const PLACEHOLDERS = {
  dec: { lat: "40.41680", lng: "-3.70380" },
  dms: { lat: `40°25'00.5"N`, lng: `3°42'13.7"O` },
};

/**
 * Entrada manual de coordenadas con validación contra los límites del mapa.
 * Acepta decimal y GMS (40°25'00.5"N) en cualquiera de los dos modos.
 */
export default function CoordForm({ projection, center, format, setFormat, onAdd }) {
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [err, setErr] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const la = parseCoordinate(lat, true);
    const lo = parseCoordinate(lng, false);
    if (la === null || lo === null) {
      setErr(
        format === "dms"
          ? `Introduce coordenadas válidas, p. ej. 40°25'00.5"N o 40.4168.`
          : "Introduce coordenadas válidas, p. ej. 40.4168."
      );
      return;
    }
    if (!projection.contains(la, lo)) {
      setErr("Fuera del área del mapa.");
      return;
    }
    setErr("");
    onAdd(la, lo);
    setLat("");
    setLng("");
  };

  const fillCenter = () => {
    if (format === "dms") {
      setLat(decToDMS(center.lat, true));
      setLng(decToDMS(center.lng, false));
    } else {
      setLat(center.lat.toFixed(5));
      setLng(center.lng.toFixed(5));
    }
  };

  const la = parseCoordinate(lat, true);
  const lo = parseCoordinate(lng, false);
  const ph = PLACEHOLDERS[format] ?? PLACEHOLDERS.dec;

  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>Añadir punto</h3>
        <div className="seg">
          <button
            className={format === "dec" ? "on" : ""}
            data-tip="Formato decimal: 40.41680"
            onClick={() => setFormat("dec")}
          >
            Decimal
          </button>
          <button
            className={format === "dms" ? "on" : ""}
            data-tip={`Grados, minutos y segundos: 40°25'00.5"N`}
            onClick={() => setFormat("dms")}
          >
            GMS
          </button>
        </div>
      </div>

      <form className="coord-form" onSubmit={submit}>
        <div className="field">
          <label>Latitud</label>
          <input
            className="mono"
            inputMode={format === "dms" ? "text" : "decimal"}
            placeholder={ph.lat}
            value={lat}
            onChange={(e) => setLat(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Longitud</label>
          <input
            className="mono"
            inputMode={format === "dms" ? "text" : "decimal"}
            placeholder={ph.lng}
            value={lng}
            onChange={(e) => setLng(e.target.value)}
          />
        </div>
        <button
          type="submit"
          className="btn-add"
          data-tip="Añadir el punto a la ruta"
          aria-label="Añadir punto"
        >
          +
        </button>
      </form>
      {lat && lng && la !== null && lo !== null && (
        <div className="dms-hint mono">
          {format === "dms"
            ? `${la.toFixed(5)}, ${lo.toFixed(5)}`
            : `${decToDMS(la, true)} · ${decToDMS(lo, false)}`}
        </div>
      )}
      {err && <div className="err">{err}</div>}
      <div className="row-actions">
        <button
          type="button"
          className="link"
          data-tip="Rellena los campos con el centro del mapa"
          onClick={fillCenter}
        >
          Usar centro del mapa
        </button>
      </div>
    </section>
  );
}
