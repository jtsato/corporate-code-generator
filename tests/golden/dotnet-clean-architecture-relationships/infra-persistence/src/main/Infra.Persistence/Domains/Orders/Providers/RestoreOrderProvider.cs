using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;

public sealed class RestoreOrderProvider(
    OrderRepository repository,
    CustomerRepository customerRepository,
    PersistenceTransaction transaction) : IRestoreOrderGateway
{
    public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return transaction.ExecuteAsync(async () =>
        {
            // The repository reports an unknown record and one that is not deleted.
            if (await repository.FindDeletedByIdAsync(id, cancellationToken) is { } current)
            {
                if (await customerRepository.FindByIdAsync(current.CustomerId, cancellationToken) is null)
                {
                    throw new ConflictException("order.customer-deleted", "Order cannot be restored because its customer is deleted.", []);
                }
            }

            return await repository.RestoreAsync(id, cancellationToken);
        }, cancellationToken);
    }
}
