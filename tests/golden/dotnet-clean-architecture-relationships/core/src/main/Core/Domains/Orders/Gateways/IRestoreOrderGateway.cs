namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

public interface IRestoreOrderGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
