using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Common.Exceptions;
using VectorRoute.Application.Dtos;

namespace VectorRoute.Application.UseCases.Auth;

public class LoginUserUseCase(
    IUserRepository users,
    IPasswordHasher passwordHasher,
    IJwtTokenGenerator tokenGenerator)
{
    public async Task<AuthResponse> ExecuteAsync(LoginRequest request, CancellationToken ct = default)
    {
        var email = request.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        var user = await users.GetByEmailAsync(email, ct);
        if (user is null || !passwordHasher.Verify(request.Password ?? string.Empty, user.PasswordHash))
            throw new AuthenticationFailedException("Email o contraseña incorrectos.", "INVALID_CREDENTIALS");

        var token = tokenGenerator.Generate(user);
        return new AuthResponse(token.Value, token.ExpiresAtUtc, user.Email, user.UserName);
    }
}
