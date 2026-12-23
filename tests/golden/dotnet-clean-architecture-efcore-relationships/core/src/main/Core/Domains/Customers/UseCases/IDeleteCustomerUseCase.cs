using Io.Example.Diamond.Core.Domains.Customers.Commands;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public interface IDeleteCustomerUseCase
{
    Task ExecuteAsync(DeleteCustomerCommand command, CancellationToken cancellationToken);
}
