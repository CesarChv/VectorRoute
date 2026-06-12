namespace VectorRoute.Application.Common.Exceptions;

/// <summary>
/// Base de las excepciones de la capa de aplicación. <see cref="Code"/> es un
/// identificador estable que el cliente usa para traducir el mensaje; el texto
/// de la excepción es solo el respaldo por defecto.
/// </summary>
public abstract class AppException(string message, string code) : Exception(message)
{
    public string Code { get; } = code;
}
