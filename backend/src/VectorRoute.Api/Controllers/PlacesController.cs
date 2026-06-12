using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VectorRoute.Application.Dtos;
using VectorRoute.Application.UseCases.Places;

namespace VectorRoute.Api.Controllers;

public class PlacesController : ApiControllerBase
{
    /// <summary>Busca lugares por nombre (p. ej. ?search=plaza&amp;lang=en).</summary>
    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType<IReadOnlyList<PlaceDto>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<PlaceDto>>> Search(
        [FromQuery] string? search,
        [FromQuery] int limit,
        [FromQuery] string? lang,
        [FromServices] SearchPlacesUseCase useCase,
        CancellationToken ct) =>
        Ok(await useCase.ExecuteAsync(search, limit <= 0 ? 6 : limit, lang, ct));
}
