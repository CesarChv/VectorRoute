using VectorRoute.Application.Abstractions;
using VectorRoute.Application.Common.Exceptions;

namespace VectorRoute.Application.UseCases.Routes;

public class DeleteRouteRequestUseCase(IRouteRequestRepository routeRequests, IUnitOfWork unitOfWork)
{
    public async Task ExecuteAsync(Guid id, Guid userId, CancellationToken ct = default)
    {
        var entity = await routeRequests.GetByIdAsync(id, userId, ct)
            ?? throw new NotFoundException("Ruta no encontrada.", "ROUTE_NOT_FOUND");

        routeRequests.Remove(entity);
        await unitOfWork.SaveChangesAsync(ct);
    }
}
