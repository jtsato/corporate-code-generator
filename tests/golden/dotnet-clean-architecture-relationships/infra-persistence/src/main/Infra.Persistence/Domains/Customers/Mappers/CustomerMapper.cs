using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Mappers;

internal static class CustomerMapper
{
    public static CustomerEntity ToEntity(Customer model)
    {
        return new CustomerEntity
        {
            Id = model.Id,
            Name = model.Name,
            Email = model.Email,
        };
    }

    public static Customer ToModel(CustomerEntity entity)
    {
        return new Customer
        {
            Id = entity.Id,
            Name = entity.Name,
            Email = entity.Email,
        };
    }

    public static CustomerTombstone ToTombstone(CustomerEntity entity)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return new CustomerTombstone
        {
            Id = entity.Id,
            Name = entity.Name,
            Email = entity.Email,
            DeletedAt = entity.DeletedAt ?? throw new InvalidOperationException("A deleted entity must have DeletedAt."),
        };
    }
}
