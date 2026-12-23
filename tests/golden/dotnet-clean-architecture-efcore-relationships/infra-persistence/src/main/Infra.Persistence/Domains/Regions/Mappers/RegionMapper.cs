using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Mappers;

internal static class RegionMapper
{
    public static RegionEntity ToEntity(Region model)
    {
        return new RegionEntity
        {
            Id = model.Id,
            Name = model.Name,
        };
    }

    public static Region ToModel(RegionEntity entity)
    {
        return new Region
        {
            Id = entity.Id,
            Name = entity.Name,
        };
    }

    public static RegionTombstone ToTombstone(RegionEntity entity)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return new RegionTombstone
        {
            Id = entity.Id,
            Name = entity.Name,
            DeletedAt = entity.DeletedAt ?? throw new InvalidOperationException("A deleted entity must have DeletedAt."),
        };
    }
}
