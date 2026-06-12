using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Dtos;

namespace VectorRoute.Application.UseCases.Map;

public class GetMapDataUseCase(IMapDataProvider mapData)
{
    public MapDataDto Execute() => mapData.GetMapData();
}
