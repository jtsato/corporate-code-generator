using Io.Example.Diamond.Core.Domains.Orders.Models;

namespace Io.Example.Diamond.Core.Domains.Orders.Gateways;

public interface IUpdateOrderGateway
{
    Task<Order?> ExecuteAsync(Order entity, CancellationToken cancellationToken);
}
