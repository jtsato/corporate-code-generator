using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public interface IRestoreOrderUseCase
{
    Task ExecuteAsync(RestoreOrderCommand command, CancellationToken cancellationToken);
}
