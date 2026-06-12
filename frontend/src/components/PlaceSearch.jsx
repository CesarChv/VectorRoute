import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { searchPlaces } from "../api/endpoints.js";
import { fmt } from "./CoordReadout.jsx";

/** Búsqueda de lugares con nombre contra GET /api/places (con debounce). */
export default function PlaceSearch({ onSelect }) {
  const { t, i18n } = useTranslation();
  const [term, setTerm] = useState("");
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    const query = term.trim();
    if (!query) {
      setMatches([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setMatches(await searchPlaces(query, i18n.language));
      } catch {
        setMatches([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [term, i18n.language]);

  return (
    <section className="sb-sec">
      <h3>{t("search.title")}</h3>
      <div className="search">
        <svg viewBox="0 0 20 20" width="16" height="16">
          <circle cx="9" cy="9" r="6" fill="none" stroke="#8A95A4" strokeWidth="1.8" />
          <path d="M14 14 L18 18" stroke="#8A95A4" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          placeholder={t("search.placeholder")}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </div>
      {matches.length > 0 && (
        <ul className="results">
          {matches.map((m) => (
            <li
              key={m.id}
              onClick={() => {
                onSelect(m);
                setTerm("");
              }}
            >
              <span>{m.name}</span>
              <span className="mono mut">
                {fmt(m.lat, 4)}, {fmt(m.lng, 4)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
