using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;

public sealed class GetDeletedCustomerByIdProvider : IGetDeletedCustomerByIdGateway
{
    private readonly CustomerRepository repository;

    public GetDeletedCustomerByIdProvider(CustomerRepository repository)
    {
        this.repository = repository;
    }

    public async Task<CustomerTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var entity = await repository.FindDeletedByIdAsync(id, cancellationToken);
        return entity is null ? null : CustomerMapper.ToTombstone(entity);
    }
}
