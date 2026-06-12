using VectorRoute.Application.Dtos;
using VectorRoute.Domain.Entities;

namespace VectorRoute.Application.Abstractions;

/// <summary>Acceso a la geometría de la ciudad generada por el motor de mapas.</summary>
public interface IMapDataProvider
{
    MapDataDto GetMapData();

    /// <summary>Lugares con nombre generados junto a la ciudad, para sembrar la base de datos.</summary>
    IReadOnlyList<Place> GetGeneratedPlaces();
}
