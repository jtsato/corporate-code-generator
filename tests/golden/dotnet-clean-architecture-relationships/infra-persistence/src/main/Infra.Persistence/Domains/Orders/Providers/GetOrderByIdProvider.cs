using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Mappers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;

public sealed class GetOrderByIdProvider : IGetOrderByIdGateway
{
    private readonly OrderRepository repository;

    public GetOrderByIdProvider(OrderRepository repository)
    {
        this.repository = repository;
    }

    public async Task<Order?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var found = await repository.FindByIdAsync(id, cancellationToken);

        return found is null ? null : OrderMapper.ToModel(found);
    }
}
