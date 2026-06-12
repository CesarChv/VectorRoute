using Microsoft.Extensions.Configuration;

namespace VectorRoute.Infrastructure.MapEngine;

/// <summary>
/// Mantiene en memoria la ciudad generada (singleton). La semilla viene de
/// configuración (Map:Seed) para que toda la aplicación comparta el mismo mapa.
/// </summary>
public class CityProvider
{
    public const int DefaultSeed = 73219;

    private readonly Lazy<CityModel> _city;

    public CityProvider(IConfiguration configuration)
    {
        var seed = configuration.GetValue<int?>("Map:Seed") ?? DefaultSeed;
        _city = new Lazy<CityModel>(() => CityGenerator.Generate(seed), isThreadSafe: true);
    }

    public CityModel City => _city.Value;
}
