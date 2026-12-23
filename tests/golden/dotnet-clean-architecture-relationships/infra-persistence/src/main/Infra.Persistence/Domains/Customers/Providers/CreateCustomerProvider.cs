using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Mappers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;

public sealed class CreateCustomerProvider : ICreateCustomerGateway
{
    private readonly CustomerRepository repository;

    public CreateCustomerProvider(CustomerRepository repository)
    {
        this.repository = repository;
    }

    public async Task<Customer> ExecuteAsync(Customer entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);

        var saved = await repository.AddAsync(CustomerMapper.ToEntity(entity), cancellationToken);

        return CustomerMapper.ToModel(saved);
    }
}
