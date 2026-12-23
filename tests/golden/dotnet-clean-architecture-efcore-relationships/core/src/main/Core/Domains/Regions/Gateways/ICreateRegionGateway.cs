using Io.Example.Diamond.Core.Domains.Regions.Models;

namespace Io.Example.Diamond.Core.Domains.Regions.Gateways;

public interface ICreateRegionGateway
{
    Task<Region> ExecuteAsync(Region entity, CancellationToken cancellationToken);
}
