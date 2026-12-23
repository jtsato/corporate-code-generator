namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

public interface IDeleteOrderGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
