namespace Io.Example.Diamond.Core.Domains.Orders.Gateways;

public interface IRestoreOrderGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
