using VectorRoute.Domain.Entities;

namespace VectorRoute.Application.Abstractions;

public record JwtToken(string Value, DateTime ExpiresAtUtc);

public interface IJwtTokenGenerator
{
    JwtToken Generate(User user);
}
