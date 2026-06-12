namespace VectorRoute.Domain.Entities;

/// <summary>Cálculo de rutas guardado: secuencia de puntos y las opciones resultantes.</summary>
public class RouteRequest
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public User? User { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public ICollection<RouteWaypoint> Waypoints { get; set; } = new List<RouteWaypoint>();
    public ICollection<RouteOption> Options { get; set; } = new List<RouteOption>();
}
