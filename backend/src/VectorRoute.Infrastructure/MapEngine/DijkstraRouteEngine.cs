using VectorRoute.Application.Abstractions;
using VectorRoute.Domain.ValueObjects;

namespace VectorRoute.Infrastructure.MapEngine;

/// <summary>
/// Motor de rutas: Dijkstra por tramo con penalización de aristas ya usadas
/// para producir alternativas, combinadas y ordenadas por duración.
/// Puerto de computeRoutes() del prototipo (design/mapdata.js).
/// </summary>
public class DijkstraRouteEngine(CityProvider cityProvider) : IRouteEngine
{
    private const double PenaltyFactor = 2.4;

    public Task<IReadOnlyList<RoutePath>> CalculateOptionsAsync(
        IReadOnlyList<GeoCoordinate> waypoints, int maxOptions, CancellationToken ct = default) =>
        Task.FromResult(CalculateOptions(waypoints, maxOptions));

    private IReadOnlyList<RoutePath> CalculateOptions(IReadOnlyList<GeoCoordinate> waypoints, int maxOptions)
    {
        var city = cityProvider.City;
        if (waypoints.Count < 2) return [];

        // Anclar cada coordenada al nodo más cercano del grafo
        var nodeIds = waypoints
            .Select(c =>
            {
                var (x, y) = city.Projection.Project(c.Latitude, c.Longitude);
                return city.NearestNode(x, y);
            })
            .ToList();

        // Alternativas por tramo
        var legAlternatives = new List<List<List<int>>>();
        for (var leg = 0; leg < nodeIds.Count - 1; leg++)
            legAlternatives.Add(ComputeLegAlternatives(city, nodeIds[leg], nodeIds[leg + 1], maxOptions));
        if (legAlternatives.Any(a => a.Count == 0)) return [];

        // Combinar tramos en rutas completas, descartando duplicados
        var options = new List<RoutePath>();
        var seenSignatures = new HashSet<string>();
        for (var o = 0; o < maxOptions; o++)
        {
            var full = new List<int>();
            for (var li = 0; li < legAlternatives.Count; li++)
            {
                var alts = legAlternatives[li];
                var chosen = alts[Math.Min(o, alts.Count - 1)];
                full.AddRange(li == 0 ? chosen : chosen.Skip(1));
            }
            var signature = string.Join(">", full);
            if (!seenSignatures.Add(signature)) continue;

            var (km, majorFraction) = MeasurePath(city, full);
            var speedKmh = 26 + 24 * majorFraction;
            var durationMin = km / speedKmh * 60;
            var coordinates = full
                .Select(id => new GeoCoordinate(city.Nodes[id].Lat, city.Nodes[id].Lng))
                .ToList();
            options.Add(new RoutePath(coordinates, km, durationMin, majorFraction));
        }

        return options
            .OrderBy(r => r.DurationMinutes)
            .Take(maxOptions)
            .ToList();
    }

    /// <summary>Hasta <paramref name="count"/> caminos distintos entre dos nodos,
    /// penalizando en cada iteración las aristas del camino anterior.</summary>
    private static List<List<int>> ComputeLegAlternatives(CityModel city, int a, int b, int count)
    {
        var paths = new List<List<int>>();
        var penalized = new HashSet<(int From, int To)>();
        var seen = new HashSet<string>();
        for (var i = 0; i < count; i++)
        {
            var path = Dijkstra(city, a, b, penalized);
            if (path is null) break;
            if (seen.Add(string.Join(">", path))) paths.Add(path);
            for (var j = 0; j < path.Count - 1; j++)
            {
                penalized.Add((path[j], path[j + 1]));
                penalized.Add((path[j + 1], path[j]));
            }
        }
        return paths;
    }

    private static List<int>? Dijkstra(CityModel city, int src, int dst, HashSet<(int, int)> penalized)
    {
        var dist = new Dictionary<int, double> { [src] = 0 };
        var prev = new Dictionary<int, int>();
        var visited = new HashSet<int>();
        var queue = new PriorityQueue<int, double>();
        queue.Enqueue(src, 0);

        while (queue.TryDequeue(out var current, out var d))
        {
            if (!visited.Add(current)) continue;
            if (current == dst) break;
            if (!city.Adjacency.TryGetValue(current, out var neighbors)) continue;
            foreach (var edge in neighbors)
            {
                var w = edge.WeightKm;
                if (penalized.Contains((current, edge.To))) w *= PenaltyFactor;
                var nd = d + w;
                if (!dist.TryGetValue(edge.To, out var known) || nd < known)
                {
                    dist[edge.To] = nd;
                    prev[edge.To] = current;
                    queue.Enqueue(edge.To, nd);
                }
            }
        }

        if (!dist.ContainsKey(dst) || !visited.Contains(dst)) return null;
        var path = new List<int> { dst };
        var p = dst;
        while (p != src)
        {
            if (!prev.TryGetValue(p, out p)) return null;
            path.Insert(0, p);
        }
        return path;
    }

    private static (double Km, double MajorFraction) MeasurePath(CityModel city, List<int> path)
    {
        double km = 0, majorKm = 0;
        for (var i = 0; i < path.Count - 1; i++)
        {
            var a = city.Nodes[path[i]];
            var b = city.Nodes[path[i + 1]];
            var segment = GeoProjection.HaversineKm(a.Lat, a.Lng, b.Lat, b.Lng);
            km += segment;
            var edge = city.Adjacency.TryGetValue(path[i], out var adj)
                ? adj.FirstOrDefault(e => e.To == path[i + 1])
                : null;
            if (edge is { Major: true }) majorKm += segment;
        }
        return (km, km > 0 ? majorKm / km : 0);
    }
}
