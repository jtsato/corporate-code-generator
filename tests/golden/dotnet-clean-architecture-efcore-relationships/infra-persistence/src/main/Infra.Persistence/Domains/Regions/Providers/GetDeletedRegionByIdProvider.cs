using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;

public sealed class GetDeletedRegionByIdProvider : IGetDeletedRegionByIdGateway
{
    private readonly RegionRepository repository;

    public GetDeletedRegionByIdProvider(RegionRepository repository)
    {
        this.repository = repository;
    }

    public async Task<RegionTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var entity = await repository.FindDeletedByIdAsync(id, cancellationToken);
        return entity is null ? null : RegionMapper.ToTombstone(entity);
    }
}
