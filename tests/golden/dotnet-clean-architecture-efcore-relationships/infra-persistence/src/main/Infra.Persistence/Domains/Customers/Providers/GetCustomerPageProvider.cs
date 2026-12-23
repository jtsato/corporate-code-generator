using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;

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
