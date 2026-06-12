namespace VectorRoute.Application.Dtos;

public record CalculateRoutesRequest(List<WaypointDto> Waypoints, int MaxOptions = 3);

public record RouteOptionDto(
    int Rank,
    string Name,
    double DistanceKm,
    double DurationMinutes,
    double MajorRoadFraction,
    IReadOnlyList<CoordinateDto> Path);

public record CalculateRoutesResponse(
    Guid? SavedRouteId,
    IReadOnlyList<WaypointDto> Waypoints,
    IReadOnlyList<RouteOptionDto> Options);

public record RouteOptionSummaryDto(
    int Rank,
    string Name,
    double DistanceKm,
    double DurationMinutes,
    double MajorRoadFraction);

public record RouteHistoryItemDto(
    Guid Id,
    DateTime CreatedAtUtc,
    IReadOnlyList<WaypointDto> Waypoints,
    IReadOnlyList<RouteOptionSummaryDto> Options);

public record RouteRequestDetailDto(
    Guid Id,
    DateTime CreatedAtUtc,
    IReadOnlyList<WaypointDto> Waypoints,
    IReadOnlyList<RouteOptionDto> Options);
