namespace Io.Example.Diamond.Core.Domains.Regions.Gateways;

public interface IRestoreRegionGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
