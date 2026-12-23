using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Mappers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;

public sealed class GetOrderPageProvider : IGetOrderPageGateway
{
    private readonly OrderRepository repository;

    public GetOrderPageProvider(OrderRepository repository)
    {
        this.repository = repository;
    }

    public async Task<PageResult<Order>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        var found = await repository.FindPageAsync(page, filter, cancellationToken);

        return new PageResult<Order>([.. found.Items.Select(OrderMapper.ToModel)], found.Page, found.Size, found.TotalItems);
    }
}
