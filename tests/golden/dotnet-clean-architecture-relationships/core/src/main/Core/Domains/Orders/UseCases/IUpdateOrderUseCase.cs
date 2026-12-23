using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public interface IUpdateOrderUseCase
{
    Task<Order> ExecuteAsync(UpdateOrderCommand command, CancellationToken cancellationToken);
}
