using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Mappers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;

public sealed class GetCustomerPageProvider : IGetCustomerPageGateway
{
    private readonly CustomerRepository repository;

    public GetCustomerPageProvider(CustomerRepository repository)
    {
        this.repository = repository;
    }

    public async Task<PageResult<Customer>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        var found = await repository.FindPageAsync(page, filter, cancellationToken);

        return new PageResult<Customer>([.. found.Items.Select(CustomerMapper.ToModel)], found.Page, found.Size, found.TotalItems);
    }
}
