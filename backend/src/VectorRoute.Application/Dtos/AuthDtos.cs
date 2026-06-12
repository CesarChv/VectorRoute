namespace VectorRoute.Application.Dtos;

public record RegisterRequest(string Email, string UserName, string Password);

public record LoginRequest(string Email, string Password);

public record AuthResponse(string Token, DateTime ExpiresAtUtc, string Email, string UserName);
