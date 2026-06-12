using System.Text.Json;
using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Common.Exceptions;
using VectorRoute.Application.Dtos;
using VectorRoute.Domain.Entities;
using VectorRoute.Domain.ValueObjects;

namespace VectorRoute.Application.UseCases.Routes;

/// <summary>
/// Calcula rutas entre los puntos indicados usando el motor de mapas propio.
/// Si hay un usuario autenticado, persiste la solicitud y sus opciones como historial.
/// </summary>
public class CalculateRoutesUseCase(
    IRouteEngine engine,
    IRouteRequestRepository routeRequests,
    IUnitOfWork unitOfWork)
{
    public const int MaxWaypoints = 12;
    public const int MaxOptionsLimit = 5;

    public async Task<CalculateRoutesResponse> ExecuteAsync(
        CalculateRoutesRequest request, Guid? userId, CancellationToken ct = default)
    {
        if (request.Waypoints is null || request.Waypoints.Count < 2)
            throw new AppValidationException("Se necesitan al menos un origen y un destino.", "MIN_WAYPOINTS");
        if (request.Waypoints.Count > MaxWaypoints)
            throw new AppValidationException($"Máximo {MaxWaypoints} puntos por ruta.", "MAX_WAYPOINTS");

        var maxOptions = Math.Clamp(request.MaxOptions, 1, MaxOptionsLimit);
        var coordinates = request.Waypoints
            .Select(w => new GeoCoordinate(w.Lat, w.Lng))
            .ToList();

        var paths = await engine.CalculateOptionsAsync(coordinates, maxOptions, ct);

        var options = paths
            .Select((p, i) => new RouteOptionDto(
                Rank: i,
                Name: i == 0 ? "Recomendada" : $"Alternativa {i}",
                DistanceKm: p.DistanceKm,
                DurationMinutes: p.DurationMinutes,
                MajorRoadFraction: p.MajorRoadFraction,
                Path: p.Coordinates.Select(c => new CoordinateDto(c.Latitude, c.Longitude)).ToList()))
            .ToList();

        Guid? savedId = null;
        if (userId is not null && options.Count > 0)
        {
            var entity = new RouteRequest { UserId = userId.Value };
            entity.Waypoints = request.Waypoints
                .Select((w, i) => new RouteWaypoint
                {
                    RouteRequestId = entity.Id,
                    Order = i,
                    Latitude = w.Lat,
                    Longitude = w.Lng,
                    Name = w.Name,
                })
                .ToList();
            entity.Options = options
                .Select(o => new RouteOption
                {
                    RouteRequestId = entity.Id,
                    Rank = o.Rank,
                    DistanceKm = o.DistanceKm,
                    DurationMinutes = o.DurationMinutes,
                    MajorRoadFraction = o.MajorRoadFraction,
                    PathJson = JsonSerializer.Serialize(o.Path.Select(c => new[] { c.Lat, c.Lng })),
                })
                .ToList();

            await routeRequests.AddAsync(entity, ct);
            await unitOfWork.SaveChangesAsync(ct);
            savedId = entity.Id;
        }

        return new CalculateRoutesResponse(savedId, request.Waypoints, options);
    }
}
