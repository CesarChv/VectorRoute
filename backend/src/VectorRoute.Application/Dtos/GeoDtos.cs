namespace VectorRoute.Application.Dtos;

public record CoordinateDto(double Lat, double Lng);

public record WaypointDto(double Lat, double Lng, string? Name);

public record PlaceDto(long Id, string Name, double Lat, double Lng);
