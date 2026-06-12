using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Dtos;
using VectorRoute.Domain.Entities;

namespace VectorRoute.Infrastructure.MapEngine;

/// <summary>Expone la geometría de la ciudad generada como DTOs para el API.</summary>
public class MapDataProvider(CityProvider cityProvider) : IMapDataProvider
{
    public MapDataDto GetMapData()
    {
        var city = cityProvider.City;
        var p = city.Projection;
        var current = city.Nodes[city.CurrentNodeId];

        return new MapDataDto(
            Width: GeoProjection.Width,
            Height: GeoProjection.Height,
            Bounds: new MapBoundsDto(p.MinLat, p.MaxLat, p.MinLng, p.MaxLng),
            Center: new CoordinateDto(GeoProjection.CenterLat, GeoProjection.CenterLng),
            CurrentLocation: new CoordinateDto(current.Lat, current.Lng),
            Nodes: city.Nodes.Values
                .OrderBy(n => n.Id)
                .Select(n => new MapNodeDto(n.Id, Math.Round(n.X, 1), Math.Round(n.Y, 1), n.Lat, n.Lng))
                .ToList(),
            Edges: city.Edges.Select(e => new MapEdgeDto(e.A, e.B, e.Major)).ToList(),
            Water: city.Water.Select(w => new WaterBodyDto(w.Cx, w.Cy, w.R)).ToList(),
            Parks: city.Parks.Select(pk => new ParkDto(pk.X, pk.Y, pk.W, pk.H)).ToList());
    }

    public IReadOnlyList<Place> GetGeneratedPlaces() =>
        cityProvider.City.Places
            .Select(pl => new Place
            {
                Name = pl.Name,
                Latitude = pl.Lat,
                Longitude = pl.Lng,
                NodeId = pl.NodeId,
            })
            .ToList();
}
