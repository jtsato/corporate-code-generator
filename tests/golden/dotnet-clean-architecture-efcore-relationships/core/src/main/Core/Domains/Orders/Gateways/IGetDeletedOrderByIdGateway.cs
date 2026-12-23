using Io.Example.Diamond.Core.Domains.Orders.Models;

namespace Io.Example.Diamond.Core.Domains.Orders.Gateways;

public interface IGetDeletedOrderByIdGateway
{
    Task<OrderTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
