using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public interface IDeleteOrderUseCase
{
    Task ExecuteAsync(DeleteOrderCommand command, CancellationToken cancellationToken);
}
