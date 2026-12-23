using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;

public sealed class GetDeletedCustomerPageProvider : IGetDeletedCustomerPageGateway
{
    private readonly CustomerRepository repository;

    public GetDeletedCustomerPageProvider(CustomerRepository repository)
    {
        this.repository = repository;
    }

    public async Task<PageResult<CustomerTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        var result = await repository.FindDeletedPageAsync(page, filter, cancellationToken);
        return new PageResult<CustomerTombstone>(result.Items.Select(CustomerMapper.ToTombstone).ToList(), result.Page, result.Size, result.TotalItems);
    }
}
