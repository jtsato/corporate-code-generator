using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Orders.Mappers;

internal static class OrderMapper
{
    public static OrderEntity ToEntity(Order model)
    {
        return new OrderEntity
        {
            Id = model.Id,
            Total = model.Total,
            BillingCustomerId = model.BillingCustomerId,
            ShippingCustomerId = model.ShippingCustomerId,
            RegionId = model.RegionId,
        };
    }

    public static Order ToModel(OrderEntity entity)
    {
        return new Order
        {
            Id = entity.Id,
            Total = entity.Total,
            BillingCustomerId = entity.BillingCustomerId,
            ShippingCustomerId = entity.ShippingCustomerId,
            RegionId = entity.RegionId,
        };
    }

    public static OrderTombstone ToTombstone(OrderEntity entity)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return new OrderTombstone
        {
            Id = entity.Id,
            Total = entity.Total,
            DeletedAt = entity.DeletedAt ?? throw new InvalidOperationException("A deleted entity must have DeletedAt."),
        };
    }
}
