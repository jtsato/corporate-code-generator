using Io.Example.Diamond.Core.Domains.Orders.Models;

namespace Io.Example.Diamond.Core.Domains.Orders.Gateways;

public interface IGetOrderByIdGateway
{
    Task<Order?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
