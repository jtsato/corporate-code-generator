using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;

public sealed class RestoreCustomerProvider(
    CustomerRepository repository,
    RegionRepository regionRepository,
    PersistenceTransaction transaction) : IRestoreCustomerGateway
{
    public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return transaction.ExecuteAsync(async () =>
        {
            await repository.LockAsync([id], cancellationToken);

            // The repository reports an unknown record and one that is not deleted.
            if (await repository.FindDeletedByIdAsync(id, cancellationToken) is { } current)
            {
                await regionRepository.LockAsync([current.RegionId], cancellationToken);
                if (await regionRepository.FindByIdAsync(current.RegionId, cancellationToken) is null)
                {
                    throw new ConflictException("customer.region-deleted", "Customer cannot be restored because its region is deleted.", []);
                }
            }

            return await repository.RestoreAsync(id, cancellationToken);
        }, cancellationToken);
    }
}
