using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Dtos;

namespace VectorRoute.Application.UseCases.Routes;

public class GetRouteHistoryUseCase(IRouteRequestRepository routeRequests)
{
    public async Task<IReadOnlyList<RouteHistoryItemDto>> ExecuteAsync(Guid userId, CancellationToken ct = default)
    {
        var items = await routeRequests.GetByUserAsync(userId, ct);
        return items
            .Select(r => new RouteHistoryItemDto(
                r.Id,
                r.CreatedAtUtc,
                r.Waypoints.OrderBy(w => w.Order)
                    .Select(w => new WaypointDto(w.Latitude, w.Longitude, w.Name)).ToList(),
                r.Options.OrderBy(o => o.Rank)
                    .Select(o => new RouteOptionSummaryDto(
                        o.Rank,
                        o.Rank == 0 ? "Recomendada" : $"Alternativa {o.Rank}",
                        o.DistanceKm,
                        o.DurationMinutes,
                        o.MajorRoadFraction))
                    .ToList()))
            .ToList();
    }
}
