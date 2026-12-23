using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;

public sealed class UpdateRegionProvider : IUpdateRegionGateway
{
    private readonly RegionRepository repository;

    public UpdateRegionProvider(RegionRepository repository)
    {
        this.repository = repository;
    }

    public async Task<Region?> ExecuteAsync(Region entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);

        var replaced = await repository.ReplaceAsync(RegionMapper.ToEntity(entity), cancellationToken);

        return replaced is null ? null : RegionMapper.ToModel(replaced);
    }
}
