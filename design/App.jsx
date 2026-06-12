/* VectorRoute — App principal */

let wpCounter = 0;

function App() {
  const [city] = useState(() => VR.generateCity(73219));
  const [waypoints, setWaypoints] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [activeRoute, setActiveRoute] = useState(0);
  const [format, setFormat] = useState("dec");
  const [calcState, setCalcState] = useState("idle");
  const [hover, setHover] = useState(null);
  const [toast, setToast] = useState(null);

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2200); };
  const invalidate = () => { setRoutes([]); setCalcState("idle"); };

  const addWaypoint = (lat, lng, name) => {
    setWaypoints((w) => [...w, { id: ++wpCounter, lat, lng, name: name || null }]);
    invalidate();
  };
  const addCoord = (lat, lng) => addWaypoint(lat, lng, null);
  const addPlace = (pl) => addWaypoint(pl.lat, pl.lng, pl.name);
  const addCurrent = () => {
    const n = city.nodes[city.current];
    addWaypoint(n.lat, n.lng, "Mi ubicación");
    flash("Punto «Mi ubicación» añadido");
  };
  const removeWp = (id) => { setWaypoints((w) => w.filter((x) => x.id !== id)); invalidate(); };
  const clearWp = () => { setWaypoints([]); invalidate(); };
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

  const calculate = () => {
    if (waypoints.length < 2) return;
    setCalcState("calc");
    setTimeout(() => {
      const nodeIds = waypoints.map((w) => VR.nearestNode(city, ...Object.values(VR.project(w.lat, w.lng))));
      const opts = VR.computeRoutes(city, nodeIds, 3);
      opts.forEach((o) => { o._city = city; });
      setRoutes(opts);
      setActiveRoute(0);
      setCalcState(opts.length ? "done" : "idle");
      if (!opts.length) flash("No se encontró ruta entre los puntos");
    }, 420);
  };

  const exportRoute = (which) => {
    const sel = which === "all" ? routes : [routes[which]];
    const features = [];
    // puntos
    waypoints.forEach((w, i) => {
      features.push({
        type: "Feature",
        properties: { role: i === 0 ? "origen" : i === waypoints.length - 1 ? "destino" : "parada", name: w.name },
        geometry: { type: "Point", coordinates: [w.lng, w.lat] },
      });
    });
    // rutas
    sel.forEach((rt, idx) => {
      features.push({
        type: "Feature",
        properties: {
          nombre: (which === "all" ? idx : which) === 0 ? "Recomendada" : "Alternativa",
          distancia_km: +rt.distanceKm.toFixed(3),
          duracion_min: Math.round(rt.durationMin),
        },
        geometry: {
          type: "LineString",
          coordinates: rt.nodes.map((nid) => [city.nodes[nid].lng, city.nodes[nid].lat]),
        },
      });
    });
    const blob = new Blob([JSON.stringify({ type: "FeatureCollection", features }, null, 2)], { type: "application/geo+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = which === "all" ? "vectorroute-rutas.geojson" : "vectorroute-ruta-" + (which + 1) + ".geojson";
    a.click();
    URL.revokeObjectURL(url);
    flash("GeoJSON exportado");
  };

  const active = routes[activeRoute];

  return (
    <div className="app">
      <Sidebar
        waypoints={waypoints} routes={routes} activeRoute={activeRoute}
        format={format} setFormat={setFormat}
        onAddCoord={addCoord} onAddPlace={addPlace} onAddCurrent={addCurrent}
        onRemove={removeWp} onReorder={reorder} onCalculate={calculate}
        onClear={clearWp} onSelectRoute={setActiveRoute} onExport={exportRoute}
        places={city.places} calcState={calcState}
      />
      <main className="map-area">
        <VectorMap
          city={city} waypoints={waypoints} routes={routes} activeRoute={activeRoute}
          onMapClick={(ll) => addCoord(ll.lat, ll.lng)}
          onHover={setHover}
        />

        {/* barra superior flotante */}
        <div className="map-top">
          <div className="chip">
            <span className="dotgreen" /> API VectorRoute · conectado
          </div>
          {active && (
            <div className="chip summary">
              <strong>{active.distanceKm.toFixed(2)} km</strong>
              <span className="sep" />
              <strong>{Math.round(active.durationMin)} min</strong>
              <span className="sep" />
              <span className="mut">{routes.length} rutas</span>
            </div>
          )}
        </div>

        {/* lectura de coordenadas */}
        <div className="map-foot">
          <div className="coord-live mono">
            {hover
              ? (format === "dms"
                ? `${VR.decToDMS(hover.lat, true)}  ${VR.decToDMS(hover.lng, false)}`
                : `${hover.lat.toFixed(5)}, ${hover.lng.toFixed(5)}`)
              : "Mueve el cursor sobre el mapa"}
          </div>
          <div className="hint">Toca el mapa para añadir un punto · arrastra para mover · rueda para zoom</div>
        </div>

        {toast && <div className="toast">{toast}</div>}
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
