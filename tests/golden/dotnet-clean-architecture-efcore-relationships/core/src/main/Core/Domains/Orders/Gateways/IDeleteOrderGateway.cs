namespace Io.Example.Diamond.Core.Domains.Orders.Gateways;

public interface IDeleteOrderGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
