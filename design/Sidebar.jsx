/* VectorRoute — Sidebar izquierdo */

function fmt(n, d) { return Number(n).toFixed(d == null ? 5 : d); }

function CoordReadout({ lat, lng, format }) {
  if (format === "dms") {
    return (
      <span className="mono">{VR.decToDMS(lat, true)} · {VR.decToDMS(lng, false)}</span>
    );
  }
  return <span className="mono">{fmt(lat)}, {fmt(lng)}</span>;
}

function Sidebar(props) {
  const {
    waypoints, routes, activeRoute, format, setFormat,
    onAddCoord, onAddPlace, onAddCurrent, onRemove, onReorder,
    onCalculate, onClear, onSelectRoute, onExport, places, calcState,
  } = props;

  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [err, setErr] = useState("");

  const submitCoord = (e) => {
    e.preventDefault();
    const la = parseFloat(lat), lo = parseFloat(lng);
    if (isNaN(la) || isNaN(lo)) { setErr("Introduce números válidos."); return; }
    if (la < VR.bounds.minLat || la > VR.bounds.maxLat || lo < VR.bounds.minLng || lo > VR.bounds.maxLng) {
      setErr("Fuera del área del mapa.");
      return;
    }
    setErr("");
    onAddCoord(la, lo);
    setLat(""); setLng("");
  };

  const fillCenter = () => {
    setLat(VR.centerLat.toFixed(5));
    setLng(VR.centerLng.toFixed(5));
  };

  const matches = search.trim()
    ? places.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 6)
    : [];

  const labelFor = (i) =>
    i === 0 ? "A" : i === waypoints.length - 1 && waypoints.length > 1
      ? "B" : String.fromCharCode(65 + i);
  const roleFor = (i) =>
    i === 0 ? "Origen" : i === waypoints.length - 1 && waypoints.length > 1
      ? "Destino" : "Parada " + i;

  return (
    <aside className="sidebar">
      <header className="sb-brand">
        <div className="sb-logo">
          <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
            <path d="M16 3 L27 9 V23 L16 29 L5 23 V9 Z" fill="none" stroke="#2C5CFF" strokeWidth="2" strokeLinejoin="round"/>
            <path d="M10 21 C 13 21 13 12 16 12 C 19 12 19 19 22 19" fill="none" stroke="#2C5CFF" strokeWidth="2.2" strokeLinecap="round"/>
            <circle cx="10" cy="21" r="2.4" fill="#16A34A"/>
            <circle cx="22" cy="19" r="2.4" fill="#111827"/>
          </svg>
          <div>
            <div className="sb-title">VectorRoute</div>
            <div className="sb-sub">Planificador de rutas</div>
          </div>
        </div>
      </header>

      <div className="sb-scroll">
        {/* Entrada de coordenadas */}
        <section className="sb-sec">
          <div className="sb-sec-head">
            <h3>Añadir punto</h3>
            <div className="seg">
              <button className={format === "dec" ? "on" : ""} onClick={() => setFormat("dec")}>Decimal</button>
              <button className={format === "dms" ? "on" : ""} onClick={() => setFormat("dms")}>GMS</button>
            </div>
          </div>

          <form className="coord-form" onSubmit={submitCoord}>
            <div className="field">
              <label>Latitud</label>
              <input className="mono" inputMode="decimal" placeholder="40.41680"
                value={lat} onChange={(e) => setLat(e.target.value)} />
            </div>
            <div className="field">
              <label>Longitud</label>
              <input className="mono" inputMode="decimal" placeholder="-3.70380"
                value={lng} onChange={(e) => setLng(e.target.value)} />
            </div>
            <button type="submit" className="btn-add" aria-label="Añadir punto">+</button>
          </form>
          {format === "dms" && lat && lng && !isNaN(parseFloat(lat)) && !isNaN(parseFloat(lng)) && (
            <div className="dms-hint mono">
              {VR.decToDMS(parseFloat(lat), true)} · {VR.decToDMS(parseFloat(lng), false)}
            </div>
          )}
          {err && <div className="err">{err}</div>}
          <div className="row-actions">
            <button className="link" onClick={fillCenter}>Usar centro del mapa</button>
            <span className="dot">·</span>
            <button className="link" onClick={onAddCurrent}>Mi ubicación</button>
          </div>
        </section>

        {/* Búsqueda por nombre */}
        <section className="sb-sec">
          <h3>Buscar lugar</h3>
          <div className="search">
            <svg viewBox="0 0 20 20" width="16" height="16"><circle cx="9" cy="9" r="6" fill="none" stroke="#8A95A4" strokeWidth="1.8"/><path d="M14 14 L18 18" stroke="#8A95A4" strokeWidth="1.8" strokeLinecap="round"/></svg>
            <input placeholder="Ej. Plaza Mayor, Estación…" value={search}
              onChange={(e) => setSearch(e.target.value)} />
          </div>
          {matches.length > 0 && (
            <ul className="results">
              {matches.map((m) => (
                <li key={m.name} onClick={() => { onAddPlace(m); setSearch(""); }}>
                  <span>{m.name}</span>
                  <span className="mono mut">{fmt(m.lat, 4)}, {fmt(m.lng, 4)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Lista de puntos */}
        <section className="sb-sec">
          <div className="sb-sec-head">
            <h3>Puntos de ruta <span className="count">{waypoints.length}</span></h3>
            {waypoints.length > 0 && <button className="link danger" onClick={onClear}>Vaciar</button>}
          </div>
          {waypoints.length === 0 ? (
            <div className="empty">
              Añade al menos un origen y un destino. Toca el mapa o introduce coordenadas.
            </div>
          ) : (
            <ul className="wp-list">
              {waypoints.map((wp, i) => (
                <li key={wp.id} className="wp">
                  <span className="pin" style={{ background: i === 0 ? "#16A34A" : i === waypoints.length - 1 ? "#111827" : "#2C5CFF" }}>{labelFor(i)}</span>
                  <div className="wp-body">
                    <div className="wp-name">{wp.name || roleFor(i)}</div>
                    <div className="wp-coord mut"><CoordReadout lat={wp.lat} lng={wp.lng} format={format} /></div>
                  </div>
                  <div className="wp-tools">
                    <button disabled={i === 0} onClick={() => onReorder(i, i - 1)} aria-label="Subir">▲</button>
                    <button disabled={i === waypoints.length - 1} onClick={() => onReorder(i, i + 1)} aria-label="Bajar">▼</button>
                    <button className="x" onClick={() => onRemove(wp.id)} aria-label="Eliminar">×</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button className="btn-primary" disabled={waypoints.length < 2 || calcState === "calc"} onClick={onCalculate}>
            {calcState === "calc" ? "Calculando…" : "Calcular rutas"}
          </button>
        </section>

        {/* Resultados */}
        {routes.length > 0 && (
          <section className="sb-sec">
            <div className="sb-sec-head">
              <h3>Rutas <span className="count">{routes.length}</span></h3>
              <button className="link" onClick={() => onExport("all")}>Exportar</button>
            </div>
            <ul className="route-list">
              {routes.map((rt, i) => {
                const color = window.ROUTE_COLORS[i % window.ROUTE_COLORS.length];
                const open = expanded === i;
                return (
                  <li key={i} className={"route " + (i === activeRoute ? "active" : "")}>
                    <button className="route-main" onClick={() => onSelectRoute(i)}>
                      <span className="route-swatch" style={{ background: color }} />
                      <div className="route-info">
                        <div className="route-top">
                          <span className="route-name">{i === 0 ? "Recomendada" : "Alternativa " + i}</span>
                          <span className="route-dur mono">{Math.round(rt.durationMin)} min</span>
                        </div>
                        <div className="route-meta mono mut">
                          {rt.distanceKm.toFixed(2)} km · {Math.round(rt.majorFrac * 100)}% vías rápidas
                        </div>
                      </div>
                    </button>
                    <button className="route-exp" onClick={() => setExpanded(open ? null : i)} aria-label="Ver coordenadas">
                      {open ? "Ocultar coordenadas" : "Coordenadas"} {open ? "▴" : "▾"}
                    </button>
                    {open && (
                      <div className="route-coords">
                        {rt.nodes.map((nid, k) => {
                          const lat = rt._city.nodes[nid].lat, lng = rt._city.nodes[nid].lng;
                          return (
                            <div key={k} className="rc-row mono">
                              <span className="rc-idx">{String(k + 1).padStart(2, "0")}</span>
                              <span>{fmt(lat)}, {fmt(lng)}</span>
                            </div>
                          );
                        })}
                        <button className="link" onClick={() => onExport(i)}>Exportar esta ruta (GeoJSON)</button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </aside>
  );
}

window.Sidebar = Sidebar;
