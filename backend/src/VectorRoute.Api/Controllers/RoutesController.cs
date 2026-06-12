using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VectorRoute.Application.Dtos;
using VectorRoute.Application.UseCases.Routes;

namespace VectorRoute.Api.Controllers;

public class RoutesController : ApiControllerBase
{
    /// <summary>
    /// Calcula hasta N rutas que pasan por los puntos indicados en orden.
    /// Anónimo permitido; con JWT, el cálculo se guarda en el historial del usuario.
    /// </summary>
    [HttpPost("calculate")]
    [AllowAnonymous]
    [ProducesResponseType<CalculateRoutesResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<CalculateRoutesResponse>> Calculate(
        [FromBody] CalculateRoutesRequest request,
        [FromServices] CalculateRoutesUseCase useCase,
        CancellationToken ct) =>
        Ok(await useCase.ExecuteAsync(request, CurrentUserId, ct));

    /// <summary>Historial de cálculos del usuario autenticado.</summary>
    [HttpGet]
    [Authorize]
    [ProducesResponseType<IReadOnlyList<RouteHistoryItemDto>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<RouteHistoryItemDto>>> GetHistory(
        [FromServices] GetRouteHistoryUseCase useCase,
        CancellationToken ct) =>
        Ok(await useCase.ExecuteAsync(CurrentUserId!.Value, ct));

    /// <summary>Detalle de un cálculo guardado, con la geometría completa de cada opción.</summary>
    [HttpGet("{id:guid}")]
    [Authorize]
    [ProducesResponseType<RouteRequestDetailDto>(StatusCodes.Status200OK)]
    public async Task<ActionResult<RouteRequestDetailDto>> GetById(
        Guid id,
        [FromServices] GetRouteRequestUseCase useCase,
        CancellationToken ct) =>
        Ok(await useCase.ExecuteAsync(id, CurrentUserId!.Value, ct));

    /// <summary>Elimina un cálculo del historial.</summary>
    [HttpDelete("{id:guid}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(
        Guid id,
        [FromServices] DeleteRouteRequestUseCase useCase,
        CancellationToken ct)
    {
        await useCase.ExecuteAsync(id, CurrentUserId!.Value, ct);
        return NoContent();
    }
}
