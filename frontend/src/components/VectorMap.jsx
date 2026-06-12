import { useCallback, useEffect, useRef, useState } from "react";
import { ROUTE_COLORS, smoothPath } from "../lib/geo.js";
import { waypointColor, waypointLabel } from "./WaypointList.jsx";

/**
 * Mapa vectorial SVG: dibuja la geometría servida por GET /api/map
 * (calles, agua, parques) más waypoints y rutas, con pan y zoom propios.
 */
export default function VectorMap({
  mapData,
  projection,
  waypoints,
  routes,
  activeRoute,
  onMapClick,
  onHover,
}) {
  const svgRef = useRef(null);
  const gRef = useRef(null);
  const [view, setView] = useState({ tx: 0, ty: 0, k: 1 });
  const drag = useRef(null);

  const W = mapData.width;
  const H = mapData.height;

  const toWorld = useCallback((clientX, clientY) => {
    const g = gRef.current;
    if (!g) return null;
    const pt = svgRef.current.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const m = g.getScreenCTM();
    if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }, []);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const onWheel = useCallback(
    (e) => {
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
    },
    [toWorld]
  );

  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, moved: false };
  };

  const onPointerMove = (e) => {
    if (drag.current) {
      const dx = e.clientX - drag.current.x;
      const dy = e.clientY - drag.current.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true;
      const scale = svgRef.current.getBoundingClientRect().width / W;
      setView((v) => ({
        ...v,
        tx: drag.current.tx + dx / scale,
        ty: drag.current.ty + dy / scale,
      }));
    }
    if (onHover) {
      const w = toWorld(e.clientX, e.clientY);
      if (w) {
        onHover(
          projection.unproject(
            clamp((w.x - view.tx) / view.k, 0, W),
            clamp((w.y - view.ty) / view.k, 0, H)
          )
        );
      }
    }
  };

  const endDrag = (e) => {
    if (drag.current && !drag.current.moved && onMapClick) {
      const w = toWorld(e.clientX, e.clientY);
      if (w) {
        const wx = clamp((w.x - view.tx) / view.k, 0, W);
        const wy = clamp((w.y - view.ty) / view.k, 0, H);
        onMapClick(projection.unproject(wx, wy));
      }
    }
    drag.current = null;
  };

  const zoomBy = (f) =>
    setView((v) => {
      const k2 = clamp(v.k * f, 0.6, 4.5);
      const cx = W / 2;
      const cy = H / 2;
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

  // Capas de calles a partir de las aristas del grafo
  const nodeById = mapData.nodeById;
  const minorRoads = [];
  const majorRoads = [];
  mapData.edges.forEach((e) => {
    const a = nodeById.get(e.a);
    const b = nodeById.get(e.b);
    if (!a || !b) return;
    (e.major ? majorRoads : minorRoads).push(
      `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`
    );
  });

  const routePoints = (rt) => rt.path.map((c) => projection.project(c.lat, c.lng));

  return (
    <div className="vm-wrap">
      <svg
        ref={svgRef}
        className="vm-svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={(e) => {
          endDrag(e);
          onHover && onHover(null);
        }}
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
          <rect x="-400" y="-400" width={W + 800} height={H + 800} fill="#EEF1F5" />
          <rect x="0" y="0" width={W} height={H} fill="url(#grid)" opacity="0.6" />

          {/* parques */}
          {mapData.parks.map((p, i) => (
            <rect
              key={"pk" + i}
              x={p.x}
              y={p.y}
              width={p.w}
              height={p.h}
              rx="16"
              fill="#D9EBDD"
              stroke="#C2DEC8"
              strokeWidth="1.5"
            />
          ))}

          {/* agua */}
          {mapData.water.map((wt, i) => (
            <circle
              key={"wt" + i}
              cx={wt.cx}
              cy={wt.cy}
              r={wt.r}
              fill="#CBDFFB"
              stroke="#B4D0F7"
              strokeWidth="2"
            />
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
            const d = smoothPath(routePoints(rt));
            return (
              <g key={"rt" + i} opacity={isActive ? 1 : 0.42}>
                <path
                  d={d}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={isActive ? 13 : 9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={isActive ? 8 : 5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {/* marcadores de waypoints */}
          {waypoints.map((wp, i) => {
            const p = projection.project(wp.lat, wp.lng);
            const col = waypointColor(i, waypoints.length);
            return (
              <g key={wp.id} transform={`translate(${p.x} ${p.y})`} filter="url(#pinShadow)">
                <path
                  d="M0 0 C -10 -16 -13 -22 -13 -29 A 13 13 0 1 1 13 -29 C 13 -22 10 -16 0 0 Z"
                  fill={col}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <circle cx="0" cy="-29" r="8.5" fill="#FFFFFF" />
                <text
                  x="0"
                  y="-25.5"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="'JetBrains Mono', monospace"
                  fill={col}
                >
                  {waypointLabel(i, waypoints.length)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* controles de mapa */}
      <div className="vm-ctrl">
        <button onClick={() => zoomBy(1.25)} aria-label="Acercar">
          +
        </button>
        <button onClick={() => zoomBy(0.8)} aria-label="Alejar">
          −
        </button>
        <button onClick={resetView} aria-label="Reiniciar vista" className="vm-ctrl-reset">
          ⤢
        </button>
      </div>
    </div>
  );
}
