using VectorRoute.Domain.Entities;

namespace VectorRoute.Application.Abstractions;

public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);
    Task<bool> EmailExistsAsync(string email, CancellationToken ct = default);
    Task AddAsync(User user, CancellationToken ct = default);
}

public interface IRouteRequestRepository
{
    Task<RouteRequest?> GetByIdAsync(Guid id, Guid userId, CancellationToken ct = default);
    Task<IReadOnlyList<RouteRequest>> GetByUserAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(RouteRequest request, CancellationToken ct = default);
    void Remove(RouteRequest request);
}

public interface IPlaceRepository
{
    Task<IReadOnlyList<Place>> SearchAsync(string? term, int limit, CancellationToken ct = default);
    Task<bool> AnyAsync(CancellationToken ct = default);
    Task AddRangeAsync(IEnumerable<Place> places, CancellationToken ct = default);
}

/// <summary>Confirma como unidad atómica los cambios pendientes de los repositorios.</summary>
public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}
