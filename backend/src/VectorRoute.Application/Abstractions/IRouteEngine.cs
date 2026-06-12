using VectorRoute.Domain.ValueObjects;

namespace VectorRoute.Application.Abstractions;

/// <summary>Resultado de una ruta calculada por el motor de rutas.</summary>
public record RoutePath(
    IReadOnlyList<GeoCoordinate> Coordinates,
    double DistanceKm,
    double DurationMinutes,
    double MajorRoadFraction);

/// <summary>
/// Motor de cálculo de rutas. Implementaciones: grafo procedural propio (Dijkstra)
/// o mundo real vía OSRM, según configuración.
/// </summary>
public interface IRouteEngine
{
    /// <summary>
    /// Calcula hasta <paramref name="maxOptions"/> rutas que pasan por todos los
    /// puntos en orden. Devuelve la lista ordenada por duración (recomendada primero);
    /// vacía si algún tramo no tiene camino.
    /// </summary>
    Task<IReadOnlyList<RoutePath>> CalculateOptionsAsync(
        IReadOnlyList<GeoCoordinate> waypoints, int maxOptions, CancellationToken ct = default);
}
