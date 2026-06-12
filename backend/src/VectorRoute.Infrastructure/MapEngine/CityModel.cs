namespace VectorRoute.Infrastructure.MapEngine;

public record CityNode(int Id, double X, double Y, int Row, int Col, double Lat, double Lng);

public record CityEdge(int A, int B, bool Major);

/// <summary>Arista de adyacencia: vecino, peso en km y si es vía rápida.</summary>
public record AdjacencyEdge(int To, double WeightKm, bool Major);

public record WaterBody(double Cx, double Cy, double R);

public record Park(double X, double Y, double W, double H);

public record CityPlace(string Name, int NodeId, double Lat, double Lng);

/// <summary>Ciudad generada proceduralmente: grafo de calles, agua, parques y gazetteer.</summary>
public class CityModel
{
    public required GeoProjection Projection { get; init; }
    public required IReadOnlyDictionary<int, CityNode> Nodes { get; init; }
    public required IReadOnlyList<CityEdge> Edges { get; init; }
    public required IReadOnlyDictionary<int, List<AdjacencyEdge>> Adjacency { get; init; }
    public required IReadOnlyList<WaterBody> Water { get; init; }
    public required IReadOnlyList<Park> Parks { get; init; }
    public required IReadOnlyList<CityPlace> Places { get; init; }
    public required int CurrentNodeId { get; init; }

    public int NearestNode(double x, double y)
    {
        var best = -1;
        var bestDist = double.PositiveInfinity;
        foreach (var node in Nodes.Values)
        {
            var d = (node.X - x) * (node.X - x) + (node.Y - y) * (node.Y - y);
            if (d < bestDist)
            {
                bestDist = d;
                best = node.Id;
            }
        }
        return best;
    }
}
