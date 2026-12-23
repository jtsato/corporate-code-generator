using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;

public sealed class UpdateCustomerProvider(
    CustomerRepository repository,
    RegionRepository regionRepository,
    PersistenceTransaction transaction) : IUpdateCustomerGateway
{
    public Task<Customer?> ExecuteAsync(Customer entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return transaction.ExecuteAsync(async () =>
        {
            await repository.LockAsync([entity.Id], cancellationToken);
            await regionRepository.LockAsync([entity.RegionId], cancellationToken);
            if (await regionRepository.FindByIdAsync(entity.RegionId, cancellationToken) is null)
            {
                throw new NotFoundException("region.not-found", "Region was not found.");
            }

            var replaced = await repository.ReplaceAsync(CustomerMapper.ToEntity(entity), cancellationToken);

            return replaced is null ? null : CustomerMapper.ToModel(replaced);
        }, cancellationToken);
    }
}
