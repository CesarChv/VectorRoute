import { useState } from "react";
import { useTranslation } from "react-i18next";
import { decToDMS, parseCoordinate } from "../lib/geo.js";

const PLACEHOLDERS = {
  dec: { lat: "40.41680", lng: "-3.70380" },
  dms: { lat: `40°25'00.5"N`, lng: `3°42'13.7"O` },
};

/**
 * Entrada manual de coordenadas con validación contra los límites del mapa.
 * Acepta decimal (punto o coma) y GMS (40°25'00.5"N) en cualquiera de los dos modos.
 */
export default function CoordForm({ projection, center, format, setFormat, onAdd }) {
  const { t } = useTranslation();
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [err, setErr] = useState("");

  const west = t("geo.west");

  const submit = (e) => {
    e.preventDefault();
    const la = parseCoordinate(lat, true);
    const lo = parseCoordinate(lng, false);
    if (la === null || lo === null) {
      setErr(format === "dms" ? t("coord.invalidDms") : t("coord.invalid"));
      return;
    }
    if (!projection.contains(la, lo)) {
      setErr(t("coord.outOfBounds"));
      return;
    }
    setErr("");
    onAdd(la, lo);
    setLat("");
    setLng("");
  };

  const fillCenter = () => {
    if (format === "dms") {
      setLat(decToDMS(center.lat, true, west));
      setLng(decToDMS(center.lng, false, west));
    } else {
      setLat(center.lat.toFixed(5));
      setLng(center.lng.toFixed(5));
    }
  };

  const la = parseCoordinate(lat, true);
  const lo = parseCoordinate(lng, false);
  const ph = format === "dms"
    ? { lat: PLACEHOLDERS.dms.lat, lng: `3°42'13.7"${west}` }
    : PLACEHOLDERS.dec;

  return (
    <section className="sb-sec">
      <div className="sb-sec-head">
        <h3>{t("coord.title")}</h3>
        <div className="seg">
          <button
            className={format === "dec" ? "on" : ""}
            data-tip={t("coord.decTip")}
            onClick={() => setFormat("dec")}
          >
            {t("coord.dec")}
          </button>
          <button
            className={format === "dms" ? "on" : ""}
            data-tip={t("coord.dmsTip")}
            onClick={() => setFormat("dms")}
          >
            {t("coord.dms")}
          </button>
        </div>
      </div>

      <form className="coord-form" onSubmit={submit}>
        <div className="field">
          <label>{t("coord.lat")}</label>
          <input
            className="mono"
            inputMode={format === "dms" ? "text" : "decimal"}
            placeholder={ph.lat}
            value={lat}
            onChange={(e) => setLat(e.target.value)}
          />
        </div>
        <div className="field">
          <label>{t("coord.lng")}</label>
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
          data-tip={t("coord.addTip")}
          aria-label={t("coord.addTip")}
        >
          +
        </button>
      </form>
      {lat && lng && la !== null && lo !== null && (
        <div className="dms-hint mono">
          {format === "dms"
            ? `${la.toFixed(5)}, ${lo.toFixed(5)}`
            : `${decToDMS(la, true, west)} · ${decToDMS(lo, false, west)}`}
        </div>
      )}
      {err && <div className="err">{err}</div>}
      <div className="row-actions">
        <button
          type="button"
          className="link"
          data-tip={t("coord.useCenterTip")}
          onClick={fillCenter}
        >
          {t("coord.useCenter")}
        </button>
      </div>
    </section>
  );
}
