namespace VectorRoute.Infrastructure.MapEngine;

/// <summary>
/// Generación procedural determinista de la ciudad: malla de calles con jitter,
/// avenidas principales y diagonales, agua, parques y lugares con nombre.
/// Puerto fiel de generateCity() del prototipo (design/mapdata.js).
/// </summary>
public static class CityGenerator
{
    private const int Cols = 18;
    private const int Rows = 13;
    private const double MarginX = 70;
    private const double MarginY = 70;

    private static readonly HashSet<int> MajorRows = [2, 6, 10];
    private static readonly HashSet<int> MajorCols = [3, 8, 13];

    private static readonly string[] PlaceNames =
    [
        "Plaza Mayor", "Estación Norte", "Mercado Central", "Parque del Río",
        "Hospital General", "Universidad", "Puerto Viejo", "Torre Vega",
        "Barrio Alto", "Aeropuerto", "Estadio Municipal", "Catedral",
        "Polígono Industrial", "Mirador del Lago", "Terminal Sur",
    ];

    public static CityModel Generate(int seed)
    {
        var projection = new GeoProjection();
        var rand = new Mulberry32(seed);
        const double w = GeoProjection.Width;
        const double h = GeoProjection.Height;
        var colW = (w - MarginX * 2) / (Cols - 1);
        var rowH = (h - MarginY * 2) / (Rows - 1);

        var water = new List<WaterBody>
        {
            new(w * 0.70, h * 0.26, 132),
            new(w * 1.01, h * 0.86, 250),
            new(w * 0.12, h * 0.92, 120),
        };
        bool InWater(double x, double y) =>
            water.Any(b => Math.Sqrt((x - b.Cx) * (x - b.Cx) + (y - b.Cy) * (y - b.Cy)) < b.R + 10);

        // Nodos: malla con jitter (menor en avenidas), descartando los que caen en agua
        var nodes = new Dictionary<int, CityNode>();
        var grid = new Dictionary<(int Row, int Col), int>();
        for (var r = 0; r < Rows; r++)
        {
            for (var c = 0; c < Cols; c++)
            {
                var isMajor = MajorRows.Contains(r) || MajorCols.Contains(c);
                var jx = (rand.Next() - 0.5) * (isMajor ? 6 : 26);
                var jy = (rand.Next() - 0.5) * (isMajor ? 6 : 26);
                var x = MarginX + c * colW + jx;
                var y = MarginY + r * rowH + jy;
                if (InWater(x, y)) continue;
                var id = r * Cols + c;
                var (lat, lng) = projection.Unproject(x, y);
                nodes[id] = new CityNode(id, x, y, r, c, lat, lng);
                grid[(r, c)] = id;
            }
        }

        // Aristas (calles); peso = distancia haversine real entre nodos
        var edges = new List<CityEdge>();
        var adjacency = new Dictionary<int, List<AdjacencyEdge>>();
        void AddEdge(int a, int b, bool major)
        {
            if (!nodes.TryGetValue(a, out var na) || !nodes.TryGetValue(b, out var nb)) return;
            var km = GeoProjection.HaversineKm(na.Lat, na.Lng, nb.Lat, nb.Lng);
            edges.Add(new CityEdge(a, b, major));
            (adjacency.TryGetValue(a, out var la) ? la : adjacency[a] = []).Add(new AdjacencyEdge(b, km, major));
            (adjacency.TryGetValue(b, out var lb) ? lb : adjacency[b] = []).Add(new AdjacencyEdge(a, km, major));
        }

        for (var r = 0; r < Rows; r++)
        {
            for (var c = 0; c < Cols; c++)
            {
                if (!grid.TryGetValue((r, c), out var idA)) continue;
                var majH = MajorRows.Contains(r);
                var majV = MajorCols.Contains(c);
                if (grid.TryGetValue((r, c + 1), out var idRight) && (majH || rand.Next() > 0.14))
                    AddEdge(idA, idRight, majH);
                if (grid.TryGetValue((r + 1, c), out var idDown) && (majV || rand.Next() > 0.14))
                    AddEdge(idA, idDown, majV);
            }
        }

        // Avenidas diagonales
        int[][] diagStart = [[1, 1], [4, 14]];
        for (var d = 0; d < diagStart.Length; d++)
        {
            var (rr, cc) = (diagStart[d][0], diagStart[d][1]);
            var dir = d == 0 ? 1 : -1;
            for (var step = 0; step < 9; step++)
            {
                if (grid.TryGetValue((rr, cc), out var a1) && grid.TryGetValue((rr + 1, cc + dir), out var b1))
                    AddEdge(a1, b1, true);
                rr += 1;
                cc += dir;
            }
        }

        // Parques decorativos entre manzanas
        var parks = new List<Park>();
        void ParkAt(int r, int c, int wc, int hr)
        {
            var p0 = grid.ContainsKey((r, c));
            var p1 = grid.ContainsKey((r + hr, c + wc));
            if (!p0 && !p1) return;
            var x0 = MarginX + c * colW + 14;
            var y0 = MarginY + r * rowH + 14;
            var x1 = MarginX + (c + wc) * colW - 14;
            var y1 = MarginY + (r + hr) * rowH - 14;
            parks.Add(new Park(x0, y0, x1 - x0, y1 - y0));
        }
        ParkAt(7, 4, 2, 2);
        ParkAt(3, 10, 2, 1);
        ParkAt(10, 14, 1, 2);

        // Gazetteer: lugares con nombre sobre nodos distintos
        var nodeIds = nodes.Keys.OrderBy(k => k).ToList();
        var places = new List<CityPlace>();
        var usedNodes = new HashSet<int>();
        foreach (var name in PlaceNames)
        {
            int pick;
            var guard = 0;
            do
            {
                pick = nodeIds[(int)Math.Floor(rand.Next() * nodeIds.Count)];
                guard++;
            } while (usedNodes.Contains(pick) && guard < 30);
            usedNodes.Add(pick);
            var node = nodes[pick];
            places.Add(new CityPlace(name, pick, node.Lat, node.Lng));
        }

        // Nodo "ubicación actual": el más cercano al centro del lienzo
        var current = nodes.Values
            .OrderBy(n => (n.X - w * 0.5) * (n.X - w * 0.5) + (n.Y - h * 0.5) * (n.Y - h * 0.5))
            .First().Id;

        return new CityModel
        {
            Projection = projection,
            Nodes = nodes,
            Edges = edges,
            Adjacency = adjacency,
            Water = water,
            Parks = parks,
            Places = places,
            CurrentNodeId = current,
        };
    }
}
