using Microsoft.EntityFrameworkCore;
using VectorRoute.Application.Abstractions;
using VectorRoute.Domain.Entities;

namespace VectorRoute.Infrastructure.Persistence.Repositories;

public class PlaceRepository(AppDbContext db) : IPlaceRepository
{
    public async Task<IReadOnlyList<Place>> SearchAsync(string? term, int limit, CancellationToken ct = default)
    {
        var query = db.Places.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(term))
        {
            var like = $"%{term.Trim()}%";
            query = query.Where(p => EF.Functions.Like(p.Name, like));
        }
        return await query.OrderBy(p => p.Name).Take(limit).ToListAsync(ct);
    }

    public Task<bool> AnyAsync(CancellationToken ct = default) => db.Places.AnyAsync(ct);

    public async Task AddRangeAsync(IEnumerable<Place> places, CancellationToken ct = default) =>
        await db.Places.AddRangeAsync(places, ct);
}
