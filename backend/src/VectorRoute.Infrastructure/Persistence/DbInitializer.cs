using Microsoft.EntityFrameworkCore;
using VectorRoute.Application.Abstractions;

namespace VectorRoute.Infrastructure.Persistence;

public static class DbInitializer
{
    /// <summary>Crea la base de datos si no existe y siembra el gazetteer desde el motor de mapas.</summary>
    public static async Task InitializeAsync(AppDbContext db, IMapDataProvider mapData, CancellationToken ct = default)
    {
        await db.Database.EnsureCreatedAsync(ct);

        if (!await db.Places.AnyAsync(ct))
        {
            await db.Places.AddRangeAsync(mapData.GetGeneratedPlaces(), ct);
            await db.SaveChangesAsync(ct);
        }
    }
}
