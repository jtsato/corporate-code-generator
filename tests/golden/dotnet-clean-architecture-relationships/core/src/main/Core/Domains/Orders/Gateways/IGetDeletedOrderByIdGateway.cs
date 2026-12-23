using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

public interface IGetDeletedOrderByIdGateway
{
    Task<OrderTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
