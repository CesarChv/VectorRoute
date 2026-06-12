namespace VectorRoute.Application.Common.Exceptions;

/// <summary>Conflicto de estado (p. ej. email ya registrado); el API la traduce a 409.</summary>
public class ConflictException(string message, string code = "CONFLICT")
    : AppException(message, code);
