using VectorRoute.Application.Dtos;

namespace VectorRoute.Application.Abstractions;

/// <summary>
/// Búsqueda de lugares por nombre. Implementaciones: gazetteer local (modo procedural)
/// o geocoder Nominatim (modo mundo real), según configuración.
/// </summary>
public interface IPlaceSearch
{
    Task<IReadOnlyList<PlaceDto>> SearchAsync(string? term, int limit, CancellationToken ct = default);
}
