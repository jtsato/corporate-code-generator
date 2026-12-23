using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Time;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;

public sealed class DeleteCustomerProvider(
    CustomerRepository repository,
    IClock clock,
    OrderRepository orderRepository,
    PersistenceTransaction transaction) : IDeleteCustomerGateway
{
    public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return transaction.ExecuteAsync(async () =>
        {
            await repository.LockAsync([id], cancellationToken);
            if (await orderRepository.ExistsActiveByBillingCustomerIdAsync(id, cancellationToken))
            {
                throw new ConflictException("customer.has-orders", "Customer has active orders.", []);
            }

            if (await orderRepository.ExistsActiveByShippingCustomerIdAsync(id, cancellationToken))
            {
                throw new ConflictException("customer.has-orders", "Customer has active orders.", []);
            }

            return await repository.SoftDeleteAsync(id, clock.GetUtcNow(), cancellationToken);
        }, cancellationToken);
    }
}
