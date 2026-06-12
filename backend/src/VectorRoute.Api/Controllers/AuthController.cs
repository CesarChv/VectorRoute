using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VectorRoute.Application.Dtos;
using VectorRoute.Application.UseCases.Auth;

namespace VectorRoute.Api.Controllers;

public class AuthController : ApiControllerBase
{
    /// <summary>Crea una cuenta y devuelve un token JWT.</summary>
    [HttpPost("register")]
    [AllowAnonymous]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<AuthResponse>> Register(
        [FromBody] RegisterRequest request,
        [FromServices] RegisterUserUseCase useCase,
        CancellationToken ct) =>
        Ok(await useCase.ExecuteAsync(request, ct));

    /// <summary>Inicia sesión y devuelve un token JWT.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<AuthResponse>> Login(
        [FromBody] LoginRequest request,
        [FromServices] LoginUserUseCase useCase,
        CancellationToken ct) =>
        Ok(await useCase.ExecuteAsync(request, ct));
}
