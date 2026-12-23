namespace Io.Example.Diamond.Core.Domains.Regions.Gateways;

public interface IDeleteRegionGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
