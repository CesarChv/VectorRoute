namespace VectorRoute.Application.Common.Exceptions;

/// <summary>Recurso inexistente o no perteneciente al usuario; el API la traduce a 404.</summary>
public class NotFoundException(string message, string code = "NOT_FOUND")
    : AppException(message, code);
