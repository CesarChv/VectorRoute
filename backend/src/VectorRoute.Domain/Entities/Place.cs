namespace VectorRoute.Domain.Entities;

/// <summary>Lugar con nombre del gazetteer de la ciudad (sembrado desde el motor de mapas).</summary>
public class Place
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int NodeId { get; set; }
}
