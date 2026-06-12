import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ROUTE_COLORS } from "../lib/geo.js";
import { waypointColor, waypointLabel } from "./WaypointList.jsx";

/* Tiles vectoriales de OpenFreeMap (datos OpenStreetMap): sin cuenta ni API key. */
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

/**
 * Mapa del mundo real con MapLibre GL. Misma interfaz que VectorMap:
 * clic para añadir puntos, marcadores A/B/…, rutas con alternativa activa resaltada.
 */
export default function WorldMap({
  center,
  zoom,
  waypoints,
  routes,
  activeRoute,
  onMapClick,
  onHover,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [ready, setReady] = useState(false);

  // Los handlers cambian en cada render; el mapa vive una sola vez.
  const handlersRef = useRef({});
  handlersRef.current = { onMapClick, onHover };

  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: [center.lng, center.lat],
      zoom,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    map.on("click", (e) =>
      handlersRef.current.onMapClick?.({ lat: e.lngLat.lat, lng: e.lngLat.lng })
    );
    map.on("mousemove", (e) =>
      handlersRef.current.onHover?.({ lat: e.lngLat.lat, lng: e.lngLat.lng })
    );
    map.on("mouseout", () => handlersRef.current.onHover?.(null));
    map.on("load", () => setReady(true));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Marcadores de waypoints
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = waypoints.map((wp, i) => {
      const el = document.createElement("div");
      el.className = "wm-pin";
      el.style.background = waypointColor(i, waypoints.length);
      el.textContent = waypointLabel(i, waypoints.length);
      return new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat([wp.lng, wp.lat])
        .addTo(map);
    });
  }, [waypoints]);

  // Rutas como capa GeoJSON (la activa se dibuja al final, encima)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    const ordered = routes
      .map((rt, i) => ({ rt, i }))
      .sort((a, b) => (a.i === activeRoute) - (b.i === activeRoute));
    const data = {
      type: "FeatureCollection",
      features: ordered.map(({ rt, i }) => ({
        type: "Feature",
        properties: {
          color: ROUTE_COLORS[i % ROUTE_COLORS.length],
          active: i === activeRoute ? 1 : 0,
        },
        geometry: {
          type: "LineString",
          coordinates: rt.path.map((c) => [c.lng, c.lat]),
        },
      })),
    };

    const source = map.getSource("routes");
    if (source) {
      source.setData(data);
    } else {
      map.addSource("routes", { type: "geojson", data });
      const activeCase = (on, off) => ["case", ["==", ["get", "active"], 1], on, off];
      map.addLayer({
        id: "routes-casing",
        type: "line",
        source: "routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#FFFFFF",
          "line-width": activeCase(10, 7),
          "line-opacity": activeCase(1, 0.55),
        },
      });
      map.addLayer({
        id: "routes-line",
        type: "line",
        source: "routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": activeCase(6, 4),
          "line-opacity": activeCase(1, 0.45),
        },
      });
    }
  }, [routes, activeRoute, ready]);

  // Encuadrar el resultado al calcular nuevas rutas
  const lastFitRef = useRef(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || routes.length === 0) return;
    const signature = routes.map((r) => r.path.length).join(",");
    if (lastFitRef.current === signature) return;
    lastFitRef.current = signature;
    const coords = routes.flatMap((rt) => rt.path.map((c) => [c.lng, c.lat]));
    const bounds = coords.reduce(
      (b, c) => b.extend(c),
      new maplibregl.LngLatBounds(coords[0], coords[0])
    );
    map.fitBounds(bounds, { padding: 90, duration: 700 });
  }, [routes]);

  return <div className="vm-wrap" ref={containerRef} />;
}
