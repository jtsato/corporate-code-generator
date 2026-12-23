using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

public interface ICreateOrderGateway
{
    Task<Order> ExecuteAsync(Order entity, CancellationToken cancellationToken);
}
