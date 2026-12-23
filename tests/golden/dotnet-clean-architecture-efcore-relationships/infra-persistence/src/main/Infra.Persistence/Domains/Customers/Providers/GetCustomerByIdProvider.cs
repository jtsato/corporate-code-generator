using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;

public sealed class GetCustomerByIdProvider : IGetCustomerByIdGateway
{
    private readonly CustomerRepository repository;

    public GetCustomerByIdProvider(CustomerRepository repository)
    {
        this.repository = repository;
    }

    public async Task<Customer?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var found = await repository.FindByIdAsync(id, cancellationToken);

        return found is null ? null : CustomerMapper.ToModel(found);
    }
}
