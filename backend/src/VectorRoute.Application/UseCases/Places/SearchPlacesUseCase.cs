using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Dtos;

namespace VectorRoute.Application.UseCases.Places;

public class SearchPlacesUseCase(IPlaceSearch placeSearch)
{
    public Task<IReadOnlyList<PlaceDto>> ExecuteAsync(
        string? term, int limit = 6, string? language = null, CancellationToken ct = default) =>
        placeSearch.SearchAsync(term, Math.Clamp(limit, 1, 25), language, ct);
}
