using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;

public sealed class CreateRegionProvider : ICreateRegionGateway
{
    private readonly RegionRepository repository;

    public CreateRegionProvider(RegionRepository repository)
    {
        this.repository = repository;
    }

    public async Task<Region> ExecuteAsync(Region entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);

        var saved = await repository.AddAsync(RegionMapper.ToEntity(entity), cancellationToken);

        return RegionMapper.ToModel(saved);
    }
}
