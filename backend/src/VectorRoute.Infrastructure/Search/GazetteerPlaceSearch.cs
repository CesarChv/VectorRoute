using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Dtos;

namespace VectorRoute.Infrastructure.Search;

/// <summary>Búsqueda sobre el gazetteer local sembrado por el motor procedural.</summary>
public class GazetteerPlaceSearch(IPlaceRepository places) : IPlaceSearch
{
    public async Task<IReadOnlyList<PlaceDto>> SearchAsync(string? term, int limit, string? language, CancellationToken ct = default)
    {
        var results = await places.SearchAsync(term, limit, ct);
        return results
            .Select(p => new PlaceDto(p.Id, p.Name, p.Latitude, p.Longitude))
            .ToList();
    }
}
