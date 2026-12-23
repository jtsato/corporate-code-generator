using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Mappers;

internal static class CustomerMapper
{
    public static CustomerEntity ToEntity(Customer model)
    {
        return new CustomerEntity
        {
            Id = model.Id,
            Name = model.Name,
            RegionId = model.RegionId,
            CreatedAt = model.CreatedAt,
            UpdatedAt = model.UpdatedAt,
        };
    }

    public static Customer ToModel(CustomerEntity entity)
    {
        return new Customer
        {
            Id = entity.Id,
            Name = entity.Name,
            RegionId = entity.RegionId,
            CreatedAt = entity.CreatedAt,
            UpdatedAt = entity.UpdatedAt,
        };
    }

    public static CustomerTombstone ToTombstone(CustomerEntity entity)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return new CustomerTombstone
        {
            Id = entity.Id,
            Name = entity.Name,
            DeletedAt = entity.DeletedAt ?? throw new InvalidOperationException("A deleted entity must have DeletedAt."),
        };
    }
}
