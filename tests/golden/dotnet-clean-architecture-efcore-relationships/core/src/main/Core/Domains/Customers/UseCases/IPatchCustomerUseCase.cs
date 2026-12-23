using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Domains.Customers.Models;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public interface IPatchCustomerUseCase
{
    Task<Customer> ExecuteAsync(PatchCustomerCommand command, CancellationToken cancellationToken);
}
