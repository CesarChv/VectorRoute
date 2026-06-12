/* VectorRoute — motor de mapa vectorial propio
 * Generación procedural determinista de una ciudad, proyección geográfica,
 * grafo de calles y cálculo de rutas (Dijkstra + alternativas).
 * Expone window.VR
 */
(function () {
  "use strict";

  // ---- Lienzo del mapa (espacio "mundo") ----
  var W = 1680, H = 1200;

  // ---- Encuadre geográfico (centrado tipo Madrid, a escala real aprox.) ----
  var centerLat = 40.4168, centerLng = -3.7038;
  var lngSpan = 0.092;
  var groundWidthKm = lngSpan * 111.32 * Math.cos(centerLat * Math.PI / 180);
  var pxPerKm = W / groundWidthKm;
  var groundHeightKm = H / pxPerKm;
  var latSpan = groundHeightKm / 110.57;
  var bounds = {
    minLng: centerLng - lngSpan / 2,
    maxLng: centerLng + lngSpan / 2,
    minLat: centerLat - latSpan / 2,
    maxLat: centerLat + latSpan / 2,
  };

  function project(lat, lng) {
    return {
      x: (lng - bounds.minLng) / (bounds.maxLng - bounds.minLng) * W,
      y: (bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat) * H,
    };
  }
  function unproject(x, y) {
    return {
      lng: bounds.minLng + (x / W) * (bounds.maxLng - bounds.minLng),
      lat: bounds.maxLat - (y / H) * (bounds.maxLat - bounds.minLat),
    };
  }
  function haversine(aLat, aLng, bLat, bLng) {
    var R = 6371;
    var dLat = (bLat - aLat) * Math.PI / 180;
    var dLng = (bLng - aLng) * Math.PI / 180;
    var s1 = Math.sin(dLat / 2), s2 = Math.sin(dLng / 2);
    var a = s1 * s1 + Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * s2 * s2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  // ---- RNG determinista (mulberry32) ----
  function rng(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- Coordenada decimal -> grados/minutos/segundos ----
  function decToDMS(dec, isLat) {
    var hemi = isLat ? (dec >= 0 ? "N" : "S") : (dec >= 0 ? "E" : "O");
    var v = Math.abs(dec);
    var d = Math.floor(v);
    var mfloat = (v - d) * 60;
    var m = Math.floor(mfloat);
    var s = (mfloat - m) * 60;
    return d + "°" + String(m).padStart(2, "0") + "'" + s.toFixed(1) + '"' + hemi;
  }

  // ---- Generación de la ciudad ----
  function generateCity(seed) {
    var rand = rng(seed);
    var cols = 18, rows = 13;
    var marginX = 70, marginY = 70;
    var colW = (W - marginX * 2) / (cols - 1);
    var rowH = (H - marginY * 2) / (rows - 1);

    // Agua (lago + bahía) — se vacían de calles
    var water = [
      { cx: W * 0.70, cy: H * 0.26, r: 132 },
      { cx: W * 1.01, cy: H * 0.86, r: 250 },
      { cx: W * 0.12, cy: H * 0.92, r: 120 },
    ];
    function inWater(x, y) {
      for (var i = 0; i < water.length; i++) {
        var d = Math.hypot(x - water[i].cx, y - water[i].cy);
        if (d < water[i].r + 10) return true;
      }
      return false;
    }

    // Avenidas principales (filas y columnas destacadas)
    var majorRows = { 2: 1, 6: 1, 10: 1 };
    var majorCols = { 3: 1, 8: 1, 13: 1 };

    var nodes = {};
    var grid = {};
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var jx = (rand() - 0.5) * (majorRows[r] || majorCols[c] ? 6 : 26);
        var jy = (rand() - 0.5) * (majorRows[r] || majorCols[c] ? 6 : 26);
        var x = marginX + c * colW + jx;
        var y = marginY + r * rowH + jy;
        if (inWater(x, y)) continue;
        var id = r * cols + c;
        var node = { id: id, x: x, y: y, r: r, c: c };
        var ll = unproject(x, y);
        node.lat = ll.lat; node.lng = ll.lng;
        nodes[id] = node;
        grid[r + "," + c] = id;
      }
    }

    // Aristas (calles)
    var edges = [];
    var adj = {};
    function addEdge(a, b, major) {
      if (!nodes[a] || !nodes[b]) return;
      var na = nodes[a], nb = nodes[b];
      var km = haversine(na.lat, na.lng, nb.lat, nb.lng);
      edges.push({ a: a, b: b, major: major });
      (adj[a] = adj[a] || []).push({ to: b, w: km, major: major });
      (adj[b] = adj[b] || []).push({ to: a, w: km, major: major });
    }
    for (var r2 = 0; r2 < rows; r2++) {
      for (var c2 = 0; c2 < cols; c2++) {
        var idA = grid[r2 + "," + c2];
        if (idA == null) continue;
        var majH = majorRows[r2];
        var majV = majorCols[c2];
        var idR = grid[r2 + "," + (c2 + 1)];
        if (idR != null && (majH || rand() > 0.14)) addEdge(idA, idR, !!majH);
        var idD = grid[(r2 + 1) + "," + c2];
        if (idD != null && (majV || rand() > 0.14)) addEdge(idA, idD, !!majV);
      }
    }
    // Un par de avenidas diagonales
    var diagStart = [[1, 1], [4, 14]];
    for (var d0 = 0; d0 < diagStart.length; d0++) {
      var rr = diagStart[d0][0], cc = diagStart[d0][1];
      var dir = d0 === 0 ? 1 : -1;
      for (var step = 0; step < 9; step++) {
        var a1 = grid[rr + "," + cc];
        var b1 = grid[(rr + 1) + "," + (cc + dir)];
        if (a1 != null && b1 != null) addEdge(a1, b1, true);
        rr += 1; cc += dir;
      }
    }

    // Parques (decorativos, entre manzanas)
    var parks = [];
    function parkAt(r, c, wc, hr) {
      var p0 = grid[r + "," + c], p1 = grid[(r + hr) + "," + (c + wc)];
      if (p0 == null && p1 == null) return;
      var x0 = marginX + c * colW + 14, y0 = marginY + r * rowH + 14;
      var x1 = marginX + (c + wc) * colW - 14, y1 = marginY + (r + hr) * rowH - 14;
      parks.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    }
    parkAt(7, 4, 2, 2);
    parkAt(3, 10, 2, 1);
    parkAt(10, 14, 1, 2);

    // Lugares con nombre (gazetteer)
    var placeNames = [
      "Plaza Mayor", "Estación Norte", "Mercado Central", "Parque del Río",
      "Hospital General", "Universidad", "Puerto Viejo", "Torre Vega",
      "Barrio Alto", "Aeropuerto", "Estadio Municipal", "Catedral",
      "Polígono Industrial", "Mirador del Lago", "Terminal Sur",
    ];
    var nodeIds = Object.keys(nodes);
    var places = [];
    var usedNodes = {};
    for (var pn = 0; pn < placeNames.length; pn++) {
      var pick, guard = 0;
      do {
        pick = nodeIds[Math.floor(rand() * nodeIds.length)];
        guard++;
      } while (usedNodes[pick] && guard < 30);
      usedNodes[pick] = 1;
      var nd = nodes[pick];
      places.push({ name: placeNames[pn], nodeId: +pick, lat: nd.lat, lng: nd.lng });
    }

    // Nodo "ubicación actual" (cerca del centro)
    var current = nearestNodeId(nodes, W * 0.5, H * 0.5);

    return {
      W: W, H: H, nodes: nodes, edges: edges, adj: adj,
      water: water, parks: parks, places: places, current: current,
      bounds: bounds,
    };
  }

  function nearestNodeId(nodes, x, y) {
    var best = null, bd = Infinity;
    for (var k in nodes) {
      var n = nodes[k];
      var d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y);
      if (d < bd) { bd = d; best = n.id; }
    }
    return best;
  }
  function nearestNode(city, x, y) { return nearestNodeId(city.nodes, x, y); }

  // ---- Dijkstra con penalización de aristas ----
  function dijkstra(city, src, dst, penalized) {
    var adj = city.adj;
    var dist = {}, prev = {}, visited = {};
    dist[src] = 0;
    // cola simple (n pequeño)
    var pq = [{ id: src, d: 0 }];
    while (pq.length) {
      // extraer mínimo
      var mi = 0;
      for (var i = 1; i < pq.length; i++) if (pq[i].d < pq[mi].d) mi = i;
      var cur = pq.splice(mi, 1)[0];
      if (visited[cur.id]) continue;
      visited[cur.id] = 1;
      if (cur.id === dst) break;
      var nb = adj[cur.id] || [];
      for (var j = 0; j < nb.length; j++) {
        var e = nb[j];
        var w = e.w;
        if (penalized && penalized[cur.id + "-" + e.to]) w *= 2.4;
        var nd = cur.d + w;
        if (dist[e.to] == null || nd < dist[e.to]) {
          dist[e.to] = nd; prev[e.to] = cur.id;
          pq.push({ id: e.to, d: nd });
        }
      }
    }
    if (dist[dst] == null) return null;
    var path = [dst], p = dst;
    while (p !== src) { p = prev[p]; if (p == null) return null; path.unshift(p); }
    return path;
  }

  function pathRealKm(city, path) {
    var km = 0, majorLen = 0;
    for (var i = 0; i < path.length - 1; i++) {
      var na = city.nodes[path[i]], nb = city.nodes[path[i + 1]];
      var seg = haversine(na.lat, na.lng, nb.lat, nb.lng);
      km += seg;
      var nb2 = (city.adj[path[i]] || []).find(function (e) { return e.to === path[i + 1]; });
      if (nb2 && nb2.major) majorLen += seg;
    }
    return { km: km, majorFrac: km > 0 ? majorLen / km : 0 };
  }

  function legAlternatives(city, a, b, count) {
    var paths = [];
    var penalized = {};
    var seen = {};
    for (var i = 0; i < count; i++) {
      var path = dijkstra(city, a, b, penalized);
      if (!path) break;
      var sig = path.join(">");
      if (!seen[sig]) { seen[sig] = 1; paths.push(path); }
      for (var j = 0; j < path.length - 1; j++) {
        penalized[path[j] + "-" + path[j + 1]] = 1;
        penalized[path[j + 1] + "-" + path[j]] = 1;
      }
    }
    return paths;
  }

  // Calcula hasta `maxOptions` rutas para la secuencia de waypoints
  function computeRoutes(city, waypointNodeIds, maxOptions) {
    maxOptions = maxOptions || 3;
    if (waypointNodeIds.length < 2) return [];
    var legAlts = [];
    for (var l = 0; l < waypointNodeIds.length - 1; l++) {
      legAlts.push(legAlternatives(city, waypointNodeIds[l], waypointNodeIds[l + 1], maxOptions));
    }
    if (legAlts.some(function (a) { return a.length === 0; })) return [];

    var options = [];
    var seenSig = {};
    for (var o = 0; o < maxOptions; o++) {
      var full = [];
      for (var li = 0; li < legAlts.length; li++) {
        var alts = legAlts[li];
        var chosen = alts[Math.min(o, alts.length - 1)];
        if (li === 0) full = full.concat(chosen);
        else full = full.concat(chosen.slice(1));
      }
      var sig = full.join(">");
      if (seenSig[sig]) continue;
      seenSig[sig] = 1;
      var stat = pathRealKm(city, full);
      var speed = 26 + 24 * stat.majorFrac; // km/h
      var dur = stat.km / speed * 60; // min
      var pts = full.map(function (id) { return { x: city.nodes[id].x, y: city.nodes[id].y }; });
      options.push({
        nodes: full, points: pts,
        distanceKm: stat.km, durationMin: dur,
        majorFrac: stat.majorFrac,
      });
    }
    // ordenar por duración (recomendada primero)
    options.sort(function (a, b) { return a.durationMin - b.durationMin; });
    return options.slice(0, maxOptions);
  }

  window.VR = {
    W: W, H: H, bounds: bounds,
    centerLat: centerLat, centerLng: centerLng,
    project: project, unproject: unproject, haversine: haversine,
    decToDMS: decToDMS, generateCity: generateCity,
    nearestNode: nearestNode, computeRoutes: computeRoutes,
  };
})();
