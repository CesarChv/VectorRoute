using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Common.Exceptions;
using VectorRoute.Application.Dtos;
using VectorRoute.Domain.Entities;

namespace VectorRoute.Application.UseCases.Auth;

public class RegisterUserUseCase(
    IUserRepository users,
    IPasswordHasher passwordHasher,
    IJwtTokenGenerator tokenGenerator,
    IUnitOfWork unitOfWork)
{
    public async Task<AuthResponse> ExecuteAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var email = request.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(email) || !email.Contains('@'))
            throw new AppValidationException("El email no es válido.", "INVALID_EMAIL");
        if (string.IsNullOrWhiteSpace(request.UserName))
            throw new AppValidationException("El nombre de usuario es obligatorio.", "USERNAME_REQUIRED");
        if (string.IsNullOrEmpty(request.Password) || request.Password.Length < 8)
            throw new AppValidationException("La contraseña debe tener al menos 8 caracteres.", "PASSWORD_TOO_SHORT");

        if (await users.EmailExistsAsync(email, ct))
            throw new ConflictException("Ya existe una cuenta con ese email.", "EMAIL_TAKEN");

        var user = new User
        {
            Email = email,
            UserName = request.UserName.Trim(),
            PasswordHash = passwordHasher.Hash(request.Password),
        };
        await users.AddAsync(user, ct);
        await unitOfWork.SaveChangesAsync(ct);

        var token = tokenGenerator.Generate(user);
        return new AuthResponse(token.Value, token.ExpiresAtUtc, user.Email, user.UserName);
    }
}
