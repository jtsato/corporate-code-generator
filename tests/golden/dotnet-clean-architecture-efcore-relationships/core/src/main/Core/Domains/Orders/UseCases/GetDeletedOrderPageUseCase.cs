using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public sealed class GetDeletedOrderPageUseCase : IGetDeletedOrderPageUseCase
{
    private readonly IGetDeletedOrderPageGateway gateway;

    public GetDeletedOrderPageUseCase(IGetDeletedOrderPageGateway gateway)
    {
        this.gateway = gateway;
    }

    public Task<PageResult<OrderTombstone>> ExecuteAsync(GetDeletedOrderPageQuery query, CancellationToken cancellationToken)
    {
        GetDeletedOrderPageQueryValidator.Validate(query);
        var page = new PageRequest(query.Page ?? PageRequest.DefaultPage, query.Size ?? PageRequest.DefaultSize, query.Sort);
        return gateway.ExecuteAsync(page, query.Filter ?? FilterExpression.Empty, cancellationToken);
    }
}
