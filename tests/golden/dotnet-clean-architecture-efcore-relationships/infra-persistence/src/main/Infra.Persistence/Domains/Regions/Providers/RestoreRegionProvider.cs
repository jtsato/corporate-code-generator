using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;

public sealed class RestoreRegionProvider : IRestoreRegionGateway
{
    private readonly RegionRepository repository;

    public RestoreRegionProvider(RegionRepository repository)
    {
        this.repository = repository;
    }

    public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken) =>
        repository.RestoreAsync(id, cancellationToken);
}
