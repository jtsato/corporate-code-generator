using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Mappers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;

public sealed class UpdateOrderProvider(
    OrderRepository repository,
    CustomerRepository customerRepository,
    PersistenceTransaction transaction) : IUpdateOrderGateway
{
    public Task<Order?> ExecuteAsync(Order entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return transaction.ExecuteAsync(async () =>
        {
            if (await customerRepository.FindByIdAsync(entity.CustomerId, cancellationToken) is null)
            {
                throw new NotFoundException("customer.not-found", "Customer was not found.");
            }

            var replaced = await repository.ReplaceAsync(OrderMapper.ToEntity(entity), cancellationToken);

            return replaced is null ? null : OrderMapper.ToModel(replaced);
        }, cancellationToken);
    }
}
