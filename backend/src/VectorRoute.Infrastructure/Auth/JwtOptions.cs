namespace VectorRoute.Infrastructure.Auth;

public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "VectorRoute";
    public string Audience { get; set; } = "VectorRoute.Client";
    /// <summary>Clave simétrica HMAC-SHA256; mínimo 32 bytes. En producción debe venir de un secreto.</summary>
    public string SigningKey { get; set; } = string.Empty;
    public int ExpiryMinutes { get; set; } = 120;
}
