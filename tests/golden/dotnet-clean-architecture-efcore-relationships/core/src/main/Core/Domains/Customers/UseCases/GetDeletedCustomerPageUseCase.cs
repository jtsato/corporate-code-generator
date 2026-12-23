using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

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
