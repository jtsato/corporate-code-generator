using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Mappers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;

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
