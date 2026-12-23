using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;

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
