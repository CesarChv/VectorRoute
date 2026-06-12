using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using VectorRoute.Application.Abstractions;
using VectorRoute.Infrastructure.Auth;
using VectorRoute.Infrastructure.MapEngine;
using VectorRoute.Infrastructure.Persistence;
using VectorRoute.Infrastructure.Persistence.Repositories;
using VectorRoute.Infrastructure.Routing;
using VectorRoute.Infrastructure.Search;

namespace VectorRoute.Infrastructure;

public static class DependencyInjection
{
    public const string WorldMode = "world";
    public const string ProceduralMode = "procedural";

    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        // Persistencia
        services.AddDbContext<AppDbContext>(options =>
            options.UseSqlite(configuration.GetConnectionString("Default") ?? "Data Source=vectorroute.db"));
        services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<AppDbContext>());
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IRouteRequestRepository, RouteRequestRepository>();
        services.AddScoped<IPlaceRepository, PlaceRepository>();

        // Ciudad procedural: siempre disponible (siembra el gazetteer y sirve GET /api/map)
        services.AddSingleton<CityProvider>();
        services.AddSingleton<IMapDataProvider, MapDataProvider>();

        // Motor de rutas y búsqueda de lugares según el modo del mapa
        var mode = configuration.GetValue<string>("Map:Mode") ?? ProceduralMode;
        if (string.Equals(mode, WorldMode, StringComparison.OrdinalIgnoreCase))
        {
            var osrmBaseUrl = configuration.GetValue<string>("Routing:OsrmBaseUrl")
                              ?? "https://router.project-osrm.org";
            var nominatimBaseUrl = configuration.GetValue<string>("Geocoding:NominatimBaseUrl")
                                   ?? "https://nominatim.openstreetmap.org";

            services.AddHttpClient<IRouteEngine, OsrmRouteEngine>(client =>
            {
                client.BaseAddress = new Uri(osrmBaseUrl.TrimEnd('/') + "/");
                client.Timeout = TimeSpan.FromSeconds(15);
                client.DefaultRequestHeaders.UserAgent.ParseAdd("VectorRoute/1.0");
            });
            services.AddHttpClient<IPlaceSearch, NominatimPlaceSearch>(client =>
            {
                client.BaseAddress = new Uri(nominatimBaseUrl.TrimEnd('/') + "/");
                client.Timeout = TimeSpan.FromSeconds(15);
                // Nominatim exige un User-Agent que identifique la aplicación
                client.DefaultRequestHeaders.UserAgent.ParseAdd("VectorRoute/1.0 (planificador de rutas; uso de desarrollo)");
            });
        }
        else
        {
            services.AddSingleton<IRouteEngine, DijkstraRouteEngine>();
            services.AddScoped<IPlaceSearch, GazetteerPlaceSearch>();
        }

        // Autenticación
        var jwtOptions = new JwtOptions();
        configuration.GetSection(JwtOptions.SectionName).Bind(jwtOptions);
        services.AddSingleton(jwtOptions);
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();

        return services;
    }
}
