using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

public interface IGetOrderByIdGateway
{
    Task<Order?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
