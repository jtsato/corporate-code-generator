using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

public interface IUpdateOrderGateway
{
    Task<Order?> ExecuteAsync(Order entity, CancellationToken cancellationToken);
}
