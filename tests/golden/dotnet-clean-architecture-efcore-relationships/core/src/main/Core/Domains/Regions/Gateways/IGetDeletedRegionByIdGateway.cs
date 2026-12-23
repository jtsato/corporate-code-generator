using Io.Example.Diamond.Core.Domains.Regions.Models;

namespace Io.Example.Diamond.Core.Domains.Regions.Gateways;

public interface IGetDeletedRegionByIdGateway
{
    Task<RegionTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
