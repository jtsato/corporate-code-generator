using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;

public sealed class DeleteRegionProvider(
    RegionRepository repository,
    CustomerRepository customerRepository,
    OrderRepository orderRepository,
    PersistenceTransaction transaction) : IDeleteRegionGateway
{
    public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return transaction.ExecuteAsync(async () =>
        {
            await repository.LockAsync([id], cancellationToken);
            if (await customerRepository.ExistsActiveByRegionIdAsync(id, cancellationToken))
            {
                throw new ConflictException("region.has-customers", "Region has active customers.", []);
            }

            if (await orderRepository.ExistsActiveByRegionIdAsync(id, cancellationToken))
            {
                throw new ConflictException("region.has-orders", "Region has active orders.", []);
            }

            return await repository.SoftDeleteAsync(id, DateTimeOffset.UtcNow, cancellationToken);
        }, cancellationToken);
    }
}
