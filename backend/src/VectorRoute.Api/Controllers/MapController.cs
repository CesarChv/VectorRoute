using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VectorRoute.Application.Dtos;
using VectorRoute.Application.UseCases.Map;

namespace VectorRoute.Api.Controllers;

public class MapController : ApiControllerBase
{
    /// <summary>Geometría completa de la ciudad (nodos, calles, agua, parques) para el render del cliente.</summary>
    [HttpGet]
    [AllowAnonymous]
    [ResponseCache(Duration = 3600)]
    [ProducesResponseType<MapDataDto>(StatusCodes.Status200OK)]
    public ActionResult<MapDataDto> Get([FromServices] GetMapDataUseCase useCase) =>
        Ok(useCase.Execute());
}
