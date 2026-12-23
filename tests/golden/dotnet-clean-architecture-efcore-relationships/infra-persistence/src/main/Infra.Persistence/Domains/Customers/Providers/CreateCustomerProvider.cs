using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;

public sealed class CreateCustomerProvider(
    CustomerRepository repository,
    RegionRepository regionRepository,
    PersistenceTransaction transaction) : ICreateCustomerGateway
{
    public Task<Customer> ExecuteAsync(Customer entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return transaction.ExecuteAsync(async () =>
        {
            await regionRepository.LockAsync([entity.RegionId], cancellationToken);
            if (await regionRepository.FindByIdAsync(entity.RegionId, cancellationToken) is null)
            {
                throw new NotFoundException("region.not-found", "Region was not found.");
            }

            return CustomerMapper.ToModel(await repository.AddAsync(CustomerMapper.ToEntity(entity), cancellationToken));
        }, cancellationToken);
    }
}
