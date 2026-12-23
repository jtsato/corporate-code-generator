using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Mappers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;

public sealed class GetDeletedOrderByIdProvider : IGetDeletedOrderByIdGateway
{
    private readonly OrderRepository repository;

    public GetDeletedOrderByIdProvider(OrderRepository repository)
    {
        this.repository = repository;
    }

    public async Task<OrderTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var entity = await repository.FindDeletedByIdAsync(id, cancellationToken);
        return entity is null ? null : OrderMapper.ToTombstone(entity);
    }
}
