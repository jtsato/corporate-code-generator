using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;

public sealed class DeleteCustomerProvider(
    CustomerRepository repository,
    OrderRepository orderRepository,
    PersistenceTransaction transaction) : IDeleteCustomerGateway
{
    public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return transaction.ExecuteAsync(async () =>
        {
            if (await orderRepository.ExistsActiveByCustomerIdAsync(id, cancellationToken))
            {
                throw new ConflictException("customer.has-orders", "Customer has active orders.", []);
            }

            return await repository.SoftDeleteAsync(id, DateTimeOffset.UtcNow, cancellationToken);
        }, cancellationToken);
    }
}
