using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public interface IDeleteCustomerUseCase
{
    Task ExecuteAsync(DeleteCustomerCommand command, CancellationToken cancellationToken);
}
