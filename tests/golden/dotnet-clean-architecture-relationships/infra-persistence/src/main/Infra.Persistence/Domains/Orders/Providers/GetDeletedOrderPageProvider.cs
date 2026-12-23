using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Mappers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;

public sealed class GetDeletedOrderPageProvider : IGetDeletedOrderPageGateway
{
    private readonly OrderRepository repository;

    public GetDeletedOrderPageProvider(OrderRepository repository)
    {
        this.repository = repository;
    }

    public async Task<PageResult<OrderTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        var result = await repository.FindDeletedPageAsync(page, filter, cancellationToken);
        return new PageResult<OrderTombstone>(result.Items.Select(OrderMapper.ToTombstone).ToList(), result.Page, result.Size, result.TotalItems);
    }
}
