using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;

public sealed class RestoreOrderProvider(
    OrderRepository repository,
    CustomerRepository customerRepository,
    RegionRepository regionRepository,
    PersistenceTransaction transaction) : IRestoreOrderGateway
{
    public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return transaction.ExecuteAsync(async () =>
        {
            await repository.LockAsync([id], cancellationToken);

            // The repository reports an unknown record and one that is not deleted.
            if (await repository.FindDeletedByIdAsync(id, cancellationToken) is { } current)
            {
                await customerRepository.LockAsync([current.BillingCustomerId, current.ShippingCustomerId], cancellationToken);
                await regionRepository.LockAsync([current.RegionId], cancellationToken);
                if (await customerRepository.FindByIdAsync(current.BillingCustomerId, cancellationToken) is null)
                {
                    throw new ConflictException("order.billing-customer-deleted", "Order cannot be restored because its billing customer is deleted.", []);
                }

                if (current.ShippingCustomerId is { } shippingCustomerId && await customerRepository.FindByIdAsync(shippingCustomerId, cancellationToken) is null)
                {
                    throw new ConflictException("order.shipping-customer-deleted", "Order cannot be restored because its shipping customer is deleted.", []);
                }

                if (current.RegionId is { } regionId && await regionRepository.FindByIdAsync(regionId, cancellationToken) is null)
                {
                    throw new ConflictException("order.region-deleted", "Order cannot be restored because its region is deleted.", []);
                }
            }

            return await repository.RestoreAsync(id, cancellationToken);
        }, cancellationToken);
    }
}
