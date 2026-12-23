using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public interface IRestoreCustomerUseCase
{
    Task ExecuteAsync(RestoreCustomerCommand command, CancellationToken cancellationToken);
}
