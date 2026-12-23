using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public interface IPatchOrderUseCase
{
    Task<Order> ExecuteAsync(PatchOrderCommand command, CancellationToken cancellationToken);
}
