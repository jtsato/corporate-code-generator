using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;

public sealed class DeleteOrderProvider : IDeleteOrderGateway
{
    private readonly OrderRepository repository;

    public DeleteOrderProvider(OrderRepository repository)
    {
        this.repository = repository;
    }

    public async Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return await repository.SoftDeleteAsync(id, DateTimeOffset.UtcNow, cancellationToken);
    }
}
