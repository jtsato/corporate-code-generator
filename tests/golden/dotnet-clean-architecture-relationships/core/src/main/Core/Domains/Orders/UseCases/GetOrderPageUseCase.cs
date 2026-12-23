using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public sealed class GetOrderPageUseCase : IGetOrderPageUseCase
{
    private readonly IGetOrderPageGateway gateway;

    public GetOrderPageUseCase(IGetOrderPageGateway gateway)
    {
        this.gateway = gateway;
    }

    public Task<PageResult<Order>> ExecuteAsync(GetOrderPageQuery query, CancellationToken cancellationToken)
    {
        GetOrderPageQueryValidator.Validate(query);

        var page = new PageRequest(query.Page ?? PageRequest.DefaultPage, query.Size ?? PageRequest.DefaultSize, query.Sort);

        return gateway.ExecuteAsync(page, query.Filter ?? FilterExpression.Empty, cancellationToken);
    }
}
