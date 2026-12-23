using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Mappers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;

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
