namespace VectorRoute.Domain.Entities;

/// <summary>Una ruta posible calculada para una solicitud (recomendada o alternativa).</summary>
public class RouteOption
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid RouteRequestId { get; set; }
    public RouteRequest? RouteRequest { get; set; }

    /// <summary>0 = recomendada; 1..n = alternativas, ordenadas por duración.</summary>
    public int Rank { get; set; }
    public double DistanceKm { get; set; }
    public double DurationMinutes { get; set; }
    /// <summary>Fracción del recorrido sobre vías rápidas (0..1).</summary>
    public double MajorRoadFraction { get; set; }
    /// <summary>Geometría de la ruta serializada como JSON: [[lat,lng], ...].</summary>
    public string PathJson { get; set; } = "[]";
}
