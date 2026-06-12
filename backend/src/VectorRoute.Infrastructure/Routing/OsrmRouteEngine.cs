using System.Globalization;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using VectorRoute.Application.Abstractions;
using VectorRoute.Domain.ValueObjects;

namespace VectorRoute.Infrastructure.Routing;

/// <summary>
/// Motor de rutas del mundo real sobre OSRM (Open Source Routing Machine).
/// Por defecto usa el servidor demo público; en producción apunta Routing:OsrmBaseUrl
/// a una instancia propia sin cambiar nada más.
/// </summary>
public class OsrmRouteEngine(HttpClient http) : IRouteEngine
{
    public async Task<IReadOnlyList<RoutePath>> CalculateOptionsAsync(
        IReadOnlyList<GeoCoordinate> waypoints, int maxOptions, CancellationToken ct = default)
    {
        if (waypoints.Count < 2) return [];

        var coords = string.Join(';', waypoints.Select(c =>
            $"{c.Longitude.ToString(CultureInfo.InvariantCulture)},{c.Latitude.ToString(CultureInfo.InvariantCulture)}"));
        // OSRM solo devuelve alternativas en trayectos sin paradas intermedias
        var alternatives = waypoints.Count == 2 && maxOptions > 1 ? $"&alternatives={maxOptions}" : string.Empty;
        var url = $"route/v1/driving/{coords}?overview=full&geometries=geojson{alternatives}";

        OsrmResponse? body;
        try
        {
            using var response = await http.GetAsync(url, ct);
            if (!response.IsSuccessStatusCode) return [];
            body = await response.Content.ReadFromJsonAsync<OsrmResponse>(cancellationToken: ct);
        }
        catch (HttpRequestException)
        {
            return [];
        }
        if (body?.Code != "Ok" || body.Routes is null) return [];

        return body.Routes
            .Where(r => r.Geometry?.Coordinates is { Count: > 1 })
            .Select(r => new RoutePath(
                Coordinates: r.Geometry!.Coordinates!
                    .Select(p => new GeoCoordinate(p[1], p[0]))
                    .ToList(),
                DistanceKm: r.Distance / 1000.0,
                DurationMinutes: r.Duration / 60.0,
                MajorRoadFraction: 0))
            .OrderBy(r => r.DurationMinutes)
            .Take(maxOptions)
            .ToList();
    }

    private record OsrmResponse(
        [property: JsonPropertyName("code")] string? Code,
        [property: JsonPropertyName("routes")] List<OsrmRoute>? Routes);

    private record OsrmRoute(
        [property: JsonPropertyName("distance")] double Distance,
        [property: JsonPropertyName("duration")] double Duration,
        [property: JsonPropertyName("geometry")] OsrmGeometry? Geometry);

    private record OsrmGeometry(
        [property: JsonPropertyName("coordinates")] List<double[]>? Coordinates);
}
