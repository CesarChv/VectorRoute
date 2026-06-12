namespace VectorRoute.Domain.Entities;

/// <summary>Punto de paso de una solicitud de ruta (origen, paradas intermedias y destino, en orden).</summary>
public class RouteWaypoint
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid RouteRequestId { get; set; }
    public RouteRequest? RouteRequest { get; set; }

    public int Order { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string? Name { get; set; }
}
