using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public sealed class GetDeletedCustomerPageUseCase : IGetDeletedCustomerPageUseCase
{
    private readonly IGetDeletedCustomerPageGateway gateway;

    public GetDeletedCustomerPageUseCase(IGetDeletedCustomerPageGateway gateway)
    {
        this.gateway = gateway;
    }

    public Task<PageResult<CustomerTombstone>> ExecuteAsync(GetDeletedCustomerPageQuery query, CancellationToken cancellationToken)
    {
        GetDeletedCustomerPageQueryValidator.Validate(query);
        var page = new PageRequest(query.Page ?? PageRequest.DefaultPage, query.Size ?? PageRequest.DefaultSize, query.Sort);
        return gateway.ExecuteAsync(page, query.Filter ?? FilterExpression.Empty, cancellationToken);
    }
}
