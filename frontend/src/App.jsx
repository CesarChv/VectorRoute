import { useEffect, useMemo, useRef, useState } from "react";
import { calculateRoutes, fetchConfig, fetchMapData } from "./api/endpoints.js";
import Sidebar from "./components/Sidebar.jsx";
import Toast from "./components/Toast.jsx";
import VectorMap from "./components/VectorMap.jsx";
import WorldMap from "./components/WorldMap.jsx";
import { buildGeoJson, createProjection, decToDMS } from "./lib/geo.js";

let wpCounter = 0;

/* En modo mundo real cualquier coordenada terrestre es válida. */
const WORLD_PROJECTION = {
  contains: (lat, lng) => lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180,
};

export default function App() {
  const [config, setConfig] = useState(null);
  const [mapData, setMapData] = useState(null);
  const [bootError, setBootError] = useState(null);
  const [waypoints, setWaypoints] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [activeRoute, setActiveRoute] = useState(0);
  const [format, setFormat] = useState("dec");
  const [calcState, setCalcState] = useState("idle");
  const [hover, setHover] = useState(null);
  const [toast, setToast] = useState(null);
  const [historyKey, setHistoryKey] = useState(0);
  const toastTimer = useRef(null);

  useEffect(() => {
    fetchConfig()
      .then(async (cfg) => {
        setConfig(cfg);
        if (cfg.mapMode !== "world") {
          const data = await fetchMapData();
          // índice por id para dibujar aristas sin búsquedas lineales
          data.nodeById = new Map(data.nodes.map((n) => [n.id, n]));
          setMapData(data);
        }
      })
      .catch((ex) => setBootError(ex.message || "No se pudo conectar con la API."));
  }, []);

  const isWorld = config?.mapMode === "world";
  const projection = useMemo(() => {
    if (isWorld) return WORLD_PROJECTION;
    return mapData ? createProjection(mapData) : null;
  }, [isWorld, mapData]);

  const center = useMemo(
    () => (config ? { lat: config.centerLat, lng: config.centerLng } : null),
    [config]
  );

  const flash = (msg) => {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  const invalidate = () => {
    setRoutes([]);
    setCalcState("idle");
  };

  const addWaypoint = (lat, lng, name) => {
    setWaypoints((w) => [...w, { id: ++wpCounter, lat, lng, name: name || null }]);
    invalidate();
  };
  const addCoord = (lat, lng) => addWaypoint(lat, lng, null);
  const addPlace = (pl) => addWaypoint(pl.lat, pl.lng, pl.name);

  const addCurrent = () => {
    if (isWorld) {
      if (!navigator.geolocation) {
        flash("Tu navegador no permite geolocalización");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          addWaypoint(pos.coords.latitude, pos.coords.longitude, "Mi ubicación");
          flash("Punto «Mi ubicación» añadido");
        },
        () => flash("No se pudo obtener tu ubicación")
      );
      return;
    }
    addWaypoint(mapData.currentLocation.lat, mapData.currentLocation.lng, "Mi ubicación");
    flash("Punto «Mi ubicación» añadido");
  };

  const removeWp = (id) => {
    setWaypoints((w) => w.filter((x) => x.id !== id));
    invalidate();
  };
  const clearWp = () => {
    setWaypoints([]);
    invalidate();
  };
  const reorder = (from, to) => {
    setWaypoints((w) => {
      if (to < 0 || to >= w.length) return w;
      const arr = w.slice();
      const [it] = arr.splice(from, 1);
      arr.splice(to, 0, it);
      return arr;
    });
    invalidate();
  };

  const calculate = async () => {
    if (waypoints.length < 2) return;
    setCalcState("calc");
    try {
      const result = await calculateRoutes(waypoints, 3);
      setRoutes(result.options);
      setActiveRoute(0);
      setCalcState(result.options.length ? "done" : "idle");
      if (!result.options.length) flash("No se encontró ruta entre los puntos");
      if (result.savedRouteId) setHistoryKey((k) => k + 1);
    } catch (ex) {
      setCalcState("idle");
      flash(ex.message || "Error al calcular la ruta");
    }
  };

  const loadFromHistory = (detail) => {
    setWaypoints(
      detail.waypoints.map((w) => ({ id: ++wpCounter, lat: w.lat, lng: w.lng, name: w.name }))
    );
    setRoutes(detail.options);
    setActiveRoute(0);
    setCalcState("done");
    flash("Cálculo cargado del historial");
  };

  const exportRoute = (which) => {
    const selected = which === "all" ? routes : [routes[which]];
    const geojson = buildGeoJson(waypoints, selected);
    const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: "application/geo+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      which === "all" ? "vectorroute-rutas.geojson" : `vectorroute-ruta-${which + 1}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
    flash("GeoJSON exportado");
  };

  if (bootError) {
    return (
      <div className="boot">
        <div className="boot-card">
          <strong>No se pudo conectar con la API VectorRoute.</strong>
          <p className="mut">{bootError}</p>
          <p className="mut">Arranca el backend (`dotnet run`) y recarga la página.</p>
        </div>
      </div>
    );
  }
  if (!config || !projection || (!isWorld && !mapData)) {
    return (
      <div className="boot">
        <div className="boot-card">Cargando mapa…</div>
      </div>
    );
  }

  const active = routes[activeRoute];

  return (
    <div className="app">
      <Sidebar
        projection={projection}
        center={center}
        currentLocation={isWorld ? true : mapData.currentLocation}
        waypoints={waypoints}
        routes={routes}
        activeRoute={activeRoute}
        format={format}
        setFormat={setFormat}
        calcState={calcState}
        historyKey={historyKey}
        onAddCoord={addCoord}
        onAddPlace={addPlace}
        onAddCurrent={addCurrent}
        onRemove={removeWp}
        onReorder={reorder}
        onClear={clearWp}
        onCalculate={calculate}
        onSelectRoute={setActiveRoute}
        onExport={exportRoute}
        onLoadHistory={loadFromHistory}
        onError={flash}
      />
      <main className="map-area">
        {isWorld ? (
          <WorldMap
            center={center}
            zoom={config.initialZoom}
            waypoints={waypoints}
            routes={routes}
            activeRoute={activeRoute}
            onMapClick={(ll) => addCoord(ll.lat, ll.lng)}
            onHover={setHover}
          />
        ) : (
          <VectorMap
            mapData={mapData}
            projection={projection}
            waypoints={waypoints}
            routes={routes}
            activeRoute={activeRoute}
            onMapClick={(ll) => addCoord(ll.lat, ll.lng)}
            onHover={setHover}
          />
        )}

        {/* barra superior flotante */}
        <div className="map-top">
          <div className="chip">
            <span className="dotgreen" />
            {isWorld ? "OpenStreetMap · OSRM · conectado" : "API VectorRoute · conectado"}
          </div>
          {active && (
            <div className="chip summary">
              <strong>{active.distanceKm.toFixed(2)} km</strong>
              <span className="sep" />
              <strong>{Math.round(active.durationMinutes)} min</strong>
              <span className="sep" />
              <span className="mut">{routes.length} rutas</span>
            </div>
          )}
        </div>

        {/* lectura de coordenadas */}
        <div className="map-foot">
          <div className="coord-live mono">
            {hover
              ? format === "dms"
                ? `${decToDMS(hover.lat, true)}  ${decToDMS(hover.lng, false)}`
                : `${hover.lat.toFixed(5)}, ${hover.lng.toFixed(5)}`
              : "Mueve el cursor sobre el mapa"}
          </div>
          <div className="hint">Toca el mapa para añadir un punto · arrastra para mover · rueda para zoom</div>
        </div>

        <Toast message={toast} />
      </main>
    </div>
  );
}
