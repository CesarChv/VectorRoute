namespace VectorRoute.Application.Dtos;

public record MapBoundsDto(double MinLat, double MaxLat, double MinLng, double MaxLng);

public record MapNodeDto(int Id, double X, double Y, double Lat, double Lng);

public record MapEdgeDto(int A, int B, bool Major);

public record WaterBodyDto(double Cx, double Cy, double R);

public record ParkDto(double X, double Y, double W, double H);

/// <summary>Geometría completa de la ciudad para que el cliente la dibuje (mapa vectorial propio).</summary>
public record MapDataDto(
    double Width,
    double Height,
    MapBoundsDto Bounds,
    CoordinateDto Center,
    CoordinateDto CurrentLocation,
    IReadOnlyList<MapNodeDto> Nodes,
    IReadOnlyList<MapEdgeDto> Edges,
    IReadOnlyList<WaterBodyDto> Water,
    IReadOnlyList<ParkDto> Parks);
