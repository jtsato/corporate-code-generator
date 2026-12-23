using Io.Example.Diamond.Core.Domains.Regions.Models;

namespace Io.Example.Diamond.Core.Domains.Regions.Gateways;

public interface IGetRegionByIdGateway
{
    Task<Region?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
