using Microsoft.Extensions.DependencyInjection;
using VectorRoute.Application.UseCases.Auth;
using VectorRoute.Application.UseCases.Map;
using VectorRoute.Application.UseCases.Places;
using VectorRoute.Application.UseCases.Routes;

namespace VectorRoute.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<RegisterUserUseCase>();
        services.AddScoped<LoginUserUseCase>();
        services.AddScoped<CalculateRoutesUseCase>();
        services.AddScoped<GetRouteHistoryUseCase>();
        services.AddScoped<GetRouteRequestUseCase>();
        services.AddScoped<DeleteRouteRequestUseCase>();
        services.AddScoped<SearchPlacesUseCase>();
        services.AddScoped<GetMapDataUseCase>();
        return services;
    }
}
