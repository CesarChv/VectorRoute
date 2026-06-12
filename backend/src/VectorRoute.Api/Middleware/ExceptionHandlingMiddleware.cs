using VectorRoute.Application.Common.Exceptions;

namespace VectorRoute.Api.Middleware;

/// <summary>Traduce las excepciones de la capa de aplicación a respuestas ProblemDetails.</summary>
public class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception ex)
        {
            var (status, title) = ex switch
            {
                AppValidationException => (StatusCodes.Status400BadRequest, "Solicitud inválida"),
                AuthenticationFailedException => (StatusCodes.Status401Unauthorized, "No autorizado"),
                NotFoundException => (StatusCodes.Status404NotFound, "No encontrado"),
                ConflictException => (StatusCodes.Status409Conflict, "Conflicto"),
                _ => (StatusCodes.Status500InternalServerError, "Error interno"),
            };

            if (status == StatusCodes.Status500InternalServerError)
                logger.LogError(ex, "Error no controlado en {Path}", context.Request.Path);

            context.Response.StatusCode = status;
            await context.Response.WriteAsJsonAsync(new
            {
                type = $"https://httpstatuses.io/{status}",
                title,
                status,
                // código estable para que el cliente traduzca el mensaje a su idioma
                code = (ex as AppException)?.Code ?? "INTERNAL",
                detail = status == StatusCodes.Status500InternalServerError
                    ? "Se produjo un error inesperado."
                    : ex.Message,
            });
        }
    }
}
