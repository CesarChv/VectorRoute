namespace VectorRoute.Application.Common.Exceptions;

/// <summary>Credenciales inválidas; el API la traduce a 401.</summary>
public class AuthenticationFailedException(string message, string code = "UNAUTHORIZED")
    : AppException(message, code);
