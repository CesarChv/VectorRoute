import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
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
  const { t, i18n } = useTranslation();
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
      .catch((ex) => setBootError(ex.message || "API error"));
  }, []);

  // título de la pestaña e idioma del documento, sincronizados con i18n
  useEffect(() => {
    document.title = t("app.title");
    document.documentElement.lang = i18n.language;
  }, [t, i18n.language]);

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

  const translateError = (ex) =>
    t(`errors.${ex.code}`, { defaultValue: ex.message || t("toast.calcError") });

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
        flash(t("toast.geoUnsupported"));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          addWaypoint(pos.coords.latitude, pos.coords.longitude, t("waypoints.myLocationName"));
          flash(t("toast.currentAdded"));
        },
        () => flash(t("toast.geoFail"))
      );
      return;
    }
    addWaypoint(mapData.currentLocation.lat, mapData.currentLocation.lng, t("waypoints.myLocationName"));
    flash(t("toast.currentAdded"));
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
      if (!result.options.length) flash(t("toast.noRoute"));
      if (result.savedRouteId) setHistoryKey((k) => k + 1);
    } catch (ex) {
      setCalcState("idle");
      flash(translateError(ex));
    }
  };

  const loadFromHistory = (detail) => {
    setWaypoints(
      detail.waypoints.map((w) => ({ id: ++wpCounter, lat: w.lat, lng: w.lng, name: w.name }))
    );
    setRoutes(detail.options);
    setActiveRoute(0);
    setCalcState("done");
    flash(t("toast.historyLoaded"));
  };

  const routeName = (rank) =>
    rank === 0 ? t("routes.recommended") : t("routes.alternative", { n: rank });

  const exportRoute = (which) => {
    const selected = (which === "all" ? routes : [routes[which]])
      .map((rt) => ({ ...rt, name: routeName(rt.rank) }));
    const geojson = buildGeoJson(waypoints, selected);
    const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: "application/geo+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      which === "all" ? "vectorroute-rutas.geojson" : `vectorroute-ruta-${which + 1}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
    flash(t("toast.exported"));
  };

  if (bootError) {
    return (
      <div className="boot">
        <div className="boot-card">
          <strong>{t("app.connectFail")}</strong>
          <p className="mut">{bootError}</p>
          <p className="mut">{t("app.connectHint")}</p>
        </div>
      </div>
    );
  }
  if (!config || !projection || (!isWorld && !mapData)) {
    return (
      <div className="boot">
        <div className="boot-card">{t("app.loading")}</div>
      </div>
    );
  }

  const active = routes[activeRoute];
  const west = t("geo.west");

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
            {isWorld ? t("app.connectedWorld") : t("app.connectedOwn")}
          </div>
          {active && (
            <div className="chip summary">
              <strong>{active.distanceKm.toFixed(2)} km</strong>
              <span className="sep" />
              <strong>
                {Math.round(active.durationMinutes)} {t("routes.min")}
              </strong>
              <span className="sep" />
              <span className="mut">{t("app.routesCount", { count: routes.length })}</span>
            </div>
          )}
        </div>

        {/* lectura de coordenadas */}
        <div className="map-foot">
          <div className="coord-live mono">
            {hover
              ? format === "dms"
                ? `${decToDMS(hover.lat, true, west)}  ${decToDMS(hover.lng, false, west)}`
                : `${hover.lat.toFixed(5)}, ${hover.lng.toFixed(5)}`
              : t("app.hoverIdle")}
          </div>
          <div className="hint">{t("app.mapHint")}</div>
        </div>

        <Toast message={toast} />
      </main>
    </div>
  );
}
