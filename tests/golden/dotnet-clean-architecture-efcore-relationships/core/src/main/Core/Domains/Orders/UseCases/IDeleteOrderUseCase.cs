using Io.Example.Diamond.Core.Domains.Orders.Commands;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public interface IDeleteOrderUseCase
{
    Task ExecuteAsync(DeleteOrderCommand command, CancellationToken cancellationToken);
}
