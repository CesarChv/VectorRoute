/* VectorRoute — Componente de mapa vectorial (SVG) */
const { useRef, useState, useEffect, useCallback } = React;
Object.assign(window, { useRef, useState, useEffect, useCallback });

const ROUTE_COLORS = ["#2C5CFF", "#0FB5AE", "#E8833A"];

function smoothPath(points) {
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

function VectorMap({ city, waypoints, routes, activeRoute, onMapClick, onHover }) {
  const svgRef = useRef(null);
  const gRef = useRef(null);
  const [view, setView] = useState({ tx: 0, ty: 0, k: 1 });
  const drag = useRef(null);

  // convertir coords de pantalla -> mundo (espacio del <g>)
  const toWorld = useCallback((clientX, clientY) => {
    const g = gRef.current;
    if (!g) return null;
    const pt = svgRef.current.createSVGPoint();
    pt.x = clientX; pt.y = clientY;
    const m = g.getScreenCTM();
    if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }, []);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const onWheel = useCallback((e) => {
    e.preventDefault();
    const w = toWorld(e.clientX, e.clientY);
    if (!w) return;
    setView((v) => {
      const k2 = clamp(v.k * (e.deltaY < 0 ? 1.12 : 0.89), 0.6, 4.5);
      // mantener el punto bajo el cursor
      const tx = w.x - (w.x - v.tx) * (k2 / v.k);
      const ty = w.y - (w.y - v.ty) * (k2 / v.k);
      return { tx, ty, k: k2 };
    });
  }, [toWorld]);

  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, moved: false };
  };
  const onPointerMove = (e) => {
    if (drag.current) {
      const dx = e.clientX - drag.current.x;
      const dy = e.clientY - drag.current.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true;
      const scale = svgRef.current.getBoundingClientRect().width / VR.W;
      setView((v) => ({ ...v, tx: drag.current.tx + dx / scale, ty: drag.current.ty + dy / scale }));
    }
    if (onHover) {
      const w = toWorld(e.clientX, e.clientY);
      if (w) {
        const ll = VR.unproject(
          clamp((w.x - view.tx) / view.k, 0, VR.W),
          clamp((w.y - view.ty) / view.k, 0, VR.H)
        );
        onHover(ll);
      }
    }
  };
  const endDrag = (e) => {
    if (drag.current && !drag.current.moved && onMapClick) {
      const w = toWorld(e.clientX, e.clientY);
      if (w) {
        const wx = clamp((w.x - view.tx) / view.k, 0, VR.W);
        const wy = clamp((w.y - view.ty) / view.k, 0, VR.H);
        onMapClick(VR.unproject(wx, wy));
      }
    }
    drag.current = null;
  };

  const zoomBy = (f) => setView((v) => {
    const k2 = clamp(v.k * f, 0.6, 4.5);
    const cx = VR.W / 2, cy = VR.H / 2;
    const tx = cx - (cx - v.tx) * (k2 / v.k);
    const ty = cy - (cy - v.ty) * (k2 / v.k);
    return { tx, ty, k: k2 };
  });
  const resetView = () => setView({ tx: 0, ty: 0, k: 1 });

  useEffect(() => {
    const el = svgRef.current;
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [onWheel]);

  if (!city) return null;

  // Construir capas de calles
  const minorRoads = [], majorRoads = [];
  city.edges.forEach((e) => {
    const a = city.nodes[e.a], b = city.nodes[e.b];
    if (!a || !b) return;
    (e.major ? majorRoads : minorRoads).push(`M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
  });

  const markerColor = (wp, i) => {
    if (i === 0) return "#16A34A";
    if (i === waypoints.length - 1 && waypoints.length > 1) return "#111827";
    return "#2C5CFF";
  };
  const markerLabel = (i) =>
    i === 0 ? "A" : i === waypoints.length - 1 && waypoints.length > 1
      ? "B" : String.fromCharCode(65 + i);

  return (
    <div className="vm-wrap">
      <svg
        ref={svgRef}
        className="vm-svg"
        viewBox={`0 0 ${VR.W} ${VR.H}`}
        preserveAspectRatio="xMidYMid slice"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={(e) => { endDrag(e); onHover && onHover(null); }}
      >
        <defs>
          <filter id="pinShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" floodColor="#1B2533" floodOpacity="0.28" />
          </filter>
          <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M48 0H0V48" fill="none" stroke="#E7EBF0" strokeWidth="1" />
          </pattern>
        </defs>

        <g ref={gRef} transform={`translate(${view.tx} ${view.ty}) scale(${view.k})`}>
          {/* fondo tierra */}
          <rect x="-400" y="-400" width={VR.W + 800} height={VR.H + 800} fill="#EEF1F5" />
          <rect x="0" y="0" width={VR.W} height={VR.H} fill="url(#grid)" opacity="0.6" />

          {/* parques */}
          {city.parks.map((p, i) => (
            <rect key={"pk" + i} x={p.x} y={p.y} width={p.w} height={p.h} rx="16"
              fill="#D9EBDD" stroke="#C2DEC8" strokeWidth="1.5" />
          ))}

          {/* agua */}
          {city.water.map((wt, i) => (
            <circle key={"wt" + i} cx={wt.cx} cy={wt.cy} r={wt.r}
              fill="#CBDFFB" stroke="#B4D0F7" strokeWidth="2" />
          ))}

          {/* calles: trazo exterior (casing) */}
          <path d={minorRoads.join(" ")} fill="none" stroke="#DFE4EB" strokeWidth="6" strokeLinecap="round" />
          <path d={majorRoads.join(" ")} fill="none" stroke="#D7C9A8" strokeWidth="13" strokeLinecap="round" />
          {/* calles: relleno */}
          <path d={minorRoads.join(" ")} fill="none" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" />
          <path d={majorRoads.join(" ")} fill="none" stroke="#FCF6E8" strokeWidth="9" strokeLinecap="round" />

          {/* rutas */}
          {routes.map((rt, i) => {
            const isActive = i === activeRoute;
            const color = ROUTE_COLORS[i % ROUTE_COLORS.length];
            return (
              <g key={"rt" + i} opacity={isActive ? 1 : 0.42}>
                <path d={smoothPath(rt.points)} fill="none" stroke="#FFFFFF"
                  strokeWidth={isActive ? 13 : 9} strokeLinecap="round" strokeLinejoin="round" />
                <path d={smoothPath(rt.points)} fill="none" stroke={color}
                  strokeWidth={isActive ? 8 : 5} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}

          {/* lugares con nombre (puntos sutiles) */}
          {city.places.map((pl, i) => {
            const n = city.nodes[pl.nodeId];
            if (!n) return null;
            return (
              <g key={"pl" + i} opacity="0.65" style={{ pointerEvents: "none" }}>
                <circle cx={n.x} cy={n.y} r="2.6" fill="#9AA6B5" />
              </g>
            );
          })}

          {/* marcadores de waypoints */}
          {waypoints.map((wp, i) => {
            const p = VR.project(wp.lat, wp.lng);
            const col = markerColor(wp, i);
            return (
              <g key={wp.id} transform={`translate(${p.x} ${p.y})`} filter="url(#pinShadow)">
                <path d="M0 0 C -10 -16 -13 -22 -13 -29 A 13 13 0 1 1 13 -29 C 13 -22 10 -16 0 0 Z"
                  fill={col} stroke="#FFFFFF" strokeWidth="2.5" />
                <circle cx="0" cy="-29" r="8.5" fill="#FFFFFF" />
                <text x="0" y="-25.5" textAnchor="middle" fontSize="11" fontWeight="700"
                  fontFamily="'JetBrains Mono', monospace" fill={col}>{markerLabel(i)}</text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* controles de mapa */}
      <div className="vm-ctrl">
        <button onClick={() => zoomBy(1.25)} aria-label="Acercar">+</button>
        <button onClick={() => zoomBy(0.8)} aria-label="Alejar">−</button>
        <button onClick={resetView} aria-label="Reiniciar vista" className="vm-ctrl-reset">⤢</button>
      </div>
    </div>
  );
}

window.VectorMap = VectorMap;
window.ROUTE_COLORS = ROUTE_COLORS;
