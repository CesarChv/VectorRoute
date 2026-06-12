/* Utilidades geográficas del cliente. La proyección se construye con los
 * bounds que devuelve GET /api/map, de modo que cliente y servidor comparten
 * exactamente el mismo encuadre. */

export function createProjection(mapData) {
  const { width, height, bounds } = mapData;
  const { minLat, maxLat, minLng, maxLng } = bounds;
  return {
    width,
    height,
    bounds,
    project(lat, lng) {
      return {
        x: ((lng - minLng) / (maxLng - minLng)) * width,
        y: ((maxLat - lat) / (maxLat - minLat)) * height,
      };
    },
    unproject(x, y) {
      return {
        lng: minLng + (x / width) * (maxLng - minLng),
        lat: maxLat - (y / height) * (maxLat - minLat),
      };
    },
    contains(lat, lng) {
      return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
    },
  };
}

/** Coordenada decimal → grados/minutos/segundos (40°25'0.5"N). `west` = "O" en es, "W" en en. */
export function decToDMS(dec, isLat, west = "O") {
  const hemi = isLat ? (dec >= 0 ? "N" : "S") : dec >= 0 ? "E" : west;
  const v = Math.abs(dec);
  const d = Math.floor(v);
  const mfloat = (v - d) * 60;
  const m = Math.floor(mfloat);
  const s = (mfloat - m) * 60;
  return `${d}°${String(m).padStart(2, "0")}'${s.toFixed(1)}"${hemi}`;
}

/**
 * Interpreta una coordenada escrita por el usuario: decimal ("40.4168", "-3.70")
 * o GMS ("40°25'00.5\"N", "3 42 13.7 O"). Devuelve el valor decimal o null.
 */
export function parseCoordinate(text, isLat) {
  const raw = String(text ?? "").trim();
  if (!raw) return null;

  // Decimal directo (acepta punto o coma como separador)
  if (/^[+-]?\d+([.,]\d+)?$/.test(raw)) {
    const v = parseFloat(raw.replace(",", "."));
    return validRange(v, isLat) ? v : null;
  }

  // GMS: grados [minutos [segundos]] [hemisferio N/S/E/W/O]
  const m = raw.match(
    /^([+-])?\s*(\d{1,3})\s*[°ºd\s]\s*(?:(\d{1,2})\s*['′m\s]\s*)?(?:(\d{1,2}(?:\.\d+)?)\s*["″s]?\s*)?([NSEWO])?\s*$/i
  );
  if (!m) return null;
  const [, sign, deg, min = "0", sec = "0", hemi] = m;
  let v = Number(deg) + Number(min) / 60 + Number(sec) / 3600;
  if (sign === "-") v = -v;
  if (hemi) {
    const h = hemi.toUpperCase();
    if (isLat && !"NS".includes(h)) return null;
    if (!isLat && !"EWO".includes(h)) return null;
    if (h === "S" || h === "W" || h === "O") v = -Math.abs(v);
    else v = Math.abs(v);
  }
  return validRange(v, isLat) ? v : null;
}

function validRange(v, isLat) {
  return isLat ? v >= -90 && v <= 90 : v >= -180 && v <= 180;
}

/** Path SVG suavizado (Catmull-Rom aproximado) por una lista de puntos {x,y}. */
export function smoothPath(points) {
  if (points.length < 2) return "";
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const t = 0.16;
    const c1x = p1.x + (p2.x - p0.x) * t;
    const c1y = p1.y + (p2.y - p0.y) * t;
    const c2x = p2.x - (p3.x - p1.x) * t;
    const c2y = p2.y - (p3.y - p1.y) * t;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Construye un FeatureCollection GeoJSON con los puntos y las rutas seleccionadas. */
export function buildGeoJson(waypoints, routes) {
  const features = [];
  waypoints.forEach((w, i) => {
    features.push({
      type: "Feature",
      properties: {
        role: i === 0 ? "origen" : i === waypoints.length - 1 ? "destino" : "parada",
        name: w.name,
      },
      geometry: { type: "Point", coordinates: [w.lng, w.lat] },
    });
  });
  routes.forEach((rt) => {
    features.push({
      type: "Feature",
      properties: {
        nombre: rt.name,
        distancia_km: +rt.distanceKm.toFixed(3),
        duracion_min: Math.round(rt.durationMinutes),
      },
      geometry: {
        type: "LineString",
        coordinates: rt.path.map((c) => [c.lng, c.lat]),
      },
    });
  });
  return { type: "FeatureCollection", features };
}

export const ROUTE_COLORS = ["#2C5CFF", "#0FB5AE", "#E8833A"];
