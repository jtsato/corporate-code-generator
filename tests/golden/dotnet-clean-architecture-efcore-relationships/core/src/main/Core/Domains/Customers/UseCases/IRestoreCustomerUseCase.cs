using Io.Example.Diamond.Core.Domains.Customers.Commands;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public interface IRestoreCustomerUseCase
{
    Task ExecuteAsync(RestoreCustomerCommand command, CancellationToken cancellationToken);
}
