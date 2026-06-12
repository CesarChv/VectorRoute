using Microsoft.EntityFrameworkCore;
using VectorRoute.Application.Abstractions;
using VectorRoute.Domain.Entities;

namespace VectorRoute.Infrastructure.Persistence.Repositories;

public class RouteRequestRepository(AppDbContext db) : IRouteRequestRepository
{
    public Task<RouteRequest?> GetByIdAsync(Guid id, Guid userId, CancellationToken ct = default) =>
        db.RouteRequests
            .Include(r => r.Waypoints)
            .Include(r => r.Options)
            .FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId, ct);

    public async Task<IReadOnlyList<RouteRequest>> GetByUserAsync(Guid userId, CancellationToken ct = default) =>
        await db.RouteRequests
            .AsNoTracking()
            .Include(r => r.Waypoints)
            .Include(r => r.Options)
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.CreatedAtUtc)
            .ToListAsync(ct);

    public async Task AddAsync(RouteRequest request, CancellationToken ct = default) =>
        await db.RouteRequests.AddAsync(request, ct);

    public void Remove(RouteRequest request) => db.RouteRequests.Remove(request);
}
