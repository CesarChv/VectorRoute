namespace VectorRoute.Application.Common.Exceptions;

/// <summary>Entrada inválida del cliente; el API la traduce a 400.</summary>
public class AppValidationException(string message) : Exception(message);
