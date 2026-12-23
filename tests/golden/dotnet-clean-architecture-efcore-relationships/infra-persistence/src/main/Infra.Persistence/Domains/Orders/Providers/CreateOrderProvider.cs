using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;

public sealed class CreateOrderProvider(
    OrderRepository repository,
    CustomerRepository customerRepository,
    RegionRepository regionRepository,
    PersistenceTransaction transaction) : ICreateOrderGateway
{
    public Task<Order> ExecuteAsync(Order entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return transaction.ExecuteAsync(async () =>
        {
            await customerRepository.LockAsync([entity.BillingCustomerId, entity.ShippingCustomerId], cancellationToken);
            await regionRepository.LockAsync([entity.RegionId], cancellationToken);
            if (await customerRepository.FindByIdAsync(entity.BillingCustomerId, cancellationToken) is null)
            {
                throw new NotFoundException("customer.not-found", "Customer was not found.");
            }

            if (entity.ShippingCustomerId is { } shippingCustomerId && await customerRepository.FindByIdAsync(shippingCustomerId, cancellationToken) is null)
            {
                throw new NotFoundException("customer.not-found", "Customer was not found.");
            }

            if (entity.RegionId is { } regionId && await regionRepository.FindByIdAsync(regionId, cancellationToken) is null)
            {
                throw new NotFoundException("region.not-found", "Region was not found.");
            }

            return OrderMapper.ToModel(await repository.AddAsync(OrderMapper.ToEntity(entity), cancellationToken));
        }, cancellationToken);
    }
}
