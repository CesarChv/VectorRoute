using System.Globalization;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Dtos;

namespace VectorRoute.Infrastructure.Search;

/// <summary>
/// Geocoder del mundo real sobre Nominatim (OpenStreetMap).
/// El servidor público exige User-Agent identificable y máx. ~1 petición/seg.
/// </summary>
public class NominatimPlaceSearch(HttpClient http) : IPlaceSearch
{
    public async Task<IReadOnlyList<PlaceDto>> SearchAsync(string? term, int limit, CancellationToken ct = default)
    {
        var query = term?.Trim();
        if (string.IsNullOrEmpty(query)) return [];

        var url = $"search?q={Uri.EscapeDataString(query)}&format=jsonv2&limit={limit}&accept-language=es";
        List<NominatimResult>? results;
        try
        {
            results = await http.GetFromJsonAsync<List<NominatimResult>>(url, ct);
        }
        catch (HttpRequestException)
        {
            return [];
        }

        return (results ?? [])
            .Where(r => r.Lat is not null && r.Lon is not null)
            .Select(r => new PlaceDto(
                r.PlaceId,
                r.DisplayName ?? query,
                double.Parse(r.Lat!, CultureInfo.InvariantCulture),
                double.Parse(r.Lon!, CultureInfo.InvariantCulture)))
            .ToList();
    }

    private record NominatimResult(
        [property: JsonPropertyName("place_id")] long PlaceId,
        [property: JsonPropertyName("display_name")] string? DisplayName,
        [property: JsonPropertyName("lat")] string? Lat,
        [property: JsonPropertyName("lon")] string? Lon);
}
