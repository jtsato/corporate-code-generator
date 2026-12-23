using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;

public sealed class GetRegionByIdProvider : IGetRegionByIdGateway
{
    private readonly RegionRepository repository;

    public GetRegionByIdProvider(RegionRepository repository)
    {
        this.repository = repository;
    }

    public async Task<Region?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var found = await repository.FindByIdAsync(id, cancellationToken);

        return found is null ? null : RegionMapper.ToModel(found);
    }
}
