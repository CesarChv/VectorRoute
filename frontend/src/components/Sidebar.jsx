import AuthPanel from "./AuthPanel.jsx";
import CoordForm from "./CoordForm.jsx";
import HistoryList from "./HistoryList.jsx";
import PlaceSearch from "./PlaceSearch.jsx";
import RouteList from "./RouteList.jsx";
import WaypointList from "./WaypointList.jsx";

/** Panel lateral: composición de los componentes reutilizables de la app. */
export default function Sidebar({
  projection,
  center,
  currentLocation,
  waypoints,
  routes,
  activeRoute,
  format,
  setFormat,
  calcState,
  historyKey,
  onAddCoord,
  onAddPlace,
  onAddCurrent,
  onRemove,
  onReorder,
  onClear,
  onCalculate,
  onSelectRoute,
  onExport,
  onLoadHistory,
  onError,
}) {
  return (
    <aside className="sidebar">
      <header className="sb-brand">
        <div className="sb-logo">
          <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
            <path
              d="M16 3 L27 9 V23 L16 29 L5 23 V9 Z"
              fill="none"
              stroke="#2C5CFF"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M10 21 C 13 21 13 12 16 12 C 19 12 19 19 22 19"
              fill="none"
              stroke="#2C5CFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="10" cy="21" r="2.4" fill="#16A34A" />
            <circle cx="22" cy="19" r="2.4" fill="#111827" />
          </svg>
          <div>
            <div className="sb-title">VectorRoute</div>
            <div className="sb-sub">Planificador de rutas</div>
          </div>
        </div>
      </header>

      <div className="sb-scroll">
        <AuthPanel />

        <CoordForm
          projection={projection}
          center={center}
          format={format}
          setFormat={setFormat}
          onAdd={onAddCoord}
        />
        {currentLocation && (
          <div className="row-actions" style={{ padding: "0 4px 12px" }}>
            <button
              className="link"
              data-tip="Usa la geolocalización del navegador"
              onClick={onAddCurrent}
            >
              Añadir mi ubicación
            </button>
          </div>
        )}

        <PlaceSearch onSelect={onAddPlace} />

        <WaypointList
          waypoints={waypoints}
          format={format}
          calcState={calcState}
          onRemove={onRemove}
          onReorder={onReorder}
          onClear={onClear}
          onCalculate={onCalculate}
        />

        <RouteList
          routes={routes}
          activeRoute={activeRoute}
          onSelect={onSelectRoute}
          onExport={onExport}
        />

        <HistoryList refreshKey={historyKey} onLoadRoute={onLoadHistory} onError={onError} />
      </div>
    </aside>
  );
}
