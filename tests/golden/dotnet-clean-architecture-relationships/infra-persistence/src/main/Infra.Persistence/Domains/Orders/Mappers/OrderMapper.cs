using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Mappers;

internal static class OrderMapper
{
    public static OrderEntity ToEntity(Order model)
    {
        return new OrderEntity
        {
            Id = model.Id,
            Total = model.Total,
            Status = model.Status,
            CustomerId = model.CustomerId,
        };
    }

    public static Order ToModel(OrderEntity entity)
    {
        return new Order
        {
            Id = entity.Id,
            Total = entity.Total,
            Status = entity.Status,
            CustomerId = entity.CustomerId,
        };
    }

    public static OrderTombstone ToTombstone(OrderEntity entity)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return new OrderTombstone
        {
            Id = entity.Id,
            Total = entity.Total,
            Status = entity.Status,
            DeletedAt = entity.DeletedAt ?? throw new InvalidOperationException("A deleted entity must have DeletedAt."),
        };
    }
}
