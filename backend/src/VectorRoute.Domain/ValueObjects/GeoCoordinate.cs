namespace VectorRoute.Domain.ValueObjects;

/// <summary>Coordenada geográfica en grados decimales (WGS84).</summary>
public readonly record struct GeoCoordinate(double Latitude, double Longitude);
