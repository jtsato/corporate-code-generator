using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;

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
