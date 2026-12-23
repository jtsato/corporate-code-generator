using Io.Example.Diamond.Core.Domains.Orders.Commands;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public interface IRestoreOrderUseCase
{
    Task ExecuteAsync(RestoreOrderCommand command, CancellationToken cancellationToken);
}
