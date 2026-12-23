using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public sealed class GetCustomerPageUseCase : IGetCustomerPageUseCase
{
    private readonly IGetCustomerPageGateway gateway;

    public GetCustomerPageUseCase(IGetCustomerPageGateway gateway)
    {
        this.gateway = gateway;
    }

    public Task<PageResult<Customer>> ExecuteAsync(GetCustomerPageQuery query, CancellationToken cancellationToken)
    {
        GetCustomerPageQueryValidator.Validate(query);

        var page = new PageRequest(query.Page ?? PageRequest.DefaultPage, query.Size ?? PageRequest.DefaultSize, query.Sort);

        return gateway.ExecuteAsync(page, query.Filter ?? FilterExpression.Empty, cancellationToken);
    }
}
