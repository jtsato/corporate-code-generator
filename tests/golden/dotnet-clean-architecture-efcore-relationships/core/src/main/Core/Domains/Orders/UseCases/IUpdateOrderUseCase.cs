using Io.Example.Diamond.Core.Domains.Orders.Commands;
using Io.Example.Diamond.Core.Domains.Orders.Models;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public interface IUpdateOrderUseCase
{
    Task<Order> ExecuteAsync(UpdateOrderCommand command, CancellationToken cancellationToken);
}
