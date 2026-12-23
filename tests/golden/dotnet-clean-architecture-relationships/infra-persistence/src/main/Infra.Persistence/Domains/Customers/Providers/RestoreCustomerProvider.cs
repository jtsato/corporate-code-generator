using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;

public sealed class RestoreCustomerProvider : IRestoreCustomerGateway
{
    private readonly CustomerRepository repository;

    public RestoreCustomerProvider(CustomerRepository repository)
    {
        this.repository = repository;
    }

    public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken) =>
        repository.RestoreAsync(id, cancellationToken);
}
