using Io.Example.Diamond.Core.Domains.Orders.Commands;
using Io.Example.Diamond.Core.Domains.Orders.Models;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public interface IPatchOrderUseCase
{
    Task<Order> ExecuteAsync(PatchOrderCommand command, CancellationToken cancellationToken);
}
