using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public interface ICreateOrderUseCase
{
    Task<Order> ExecuteAsync(CreateOrderCommand command, CancellationToken cancellationToken);
}
