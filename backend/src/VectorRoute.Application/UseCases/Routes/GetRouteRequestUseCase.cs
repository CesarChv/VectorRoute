using System.Text.Json;
using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Common.Exceptions;
using VectorRoute.Application.Dtos;

namespace VectorRoute.Application.UseCases.Routes;

public class GetRouteRequestUseCase(IRouteRequestRepository routeRequests)
{
    public async Task<RouteRequestDetailDto> ExecuteAsync(Guid id, Guid userId, CancellationToken ct = default)
    {
        var entity = await routeRequests.GetByIdAsync(id, userId, ct)
            ?? throw new NotFoundException("Ruta no encontrada.", "ROUTE_NOT_FOUND");

        return new RouteRequestDetailDto(
            entity.Id,
            entity.CreatedAtUtc,
            entity.Waypoints.OrderBy(w => w.Order)
                .Select(w => new WaypointDto(w.Latitude, w.Longitude, w.Name)).ToList(),
            entity.Options.OrderBy(o => o.Rank)
                .Select(o => new RouteOptionDto(
                    o.Rank,
                    o.Rank == 0 ? "Recomendada" : $"Alternativa {o.Rank}",
                    o.DistanceKm,
                    o.DurationMinutes,
                    o.MajorRoadFraction,
                    DeserializePath(o.PathJson)))
                .ToList());
    }

    private static IReadOnlyList<CoordinateDto> DeserializePath(string pathJson)
    {
        var pairs = JsonSerializer.Deserialize<double[][]>(pathJson) ?? [];
        return pairs.Select(p => new CoordinateDto(p[0], p[1])).ToList();
    }
}
