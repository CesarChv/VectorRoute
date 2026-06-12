using VectorRoute.Application.Dtos;

namespace VectorRoute.Application.Abstractions;

/// <summary>
/// Búsqueda de lugares por nombre. Implementaciones: gazetteer local (modo procedural)
/// o geocoder Nominatim (modo mundo real), según configuración.
/// </summary>
public interface IPlaceSearch
{
    /// <param name="language">Código de idioma preferido para los resultados (es, en…); puede ignorarse.</param>
    Task<IReadOnlyList<PlaceDto>> SearchAsync(string? term, int limit, string? language, CancellationToken ct = default);
}
