using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public interface IPatchCustomerUseCase
{
    Task<Customer> ExecuteAsync(PatchCustomerCommand command, CancellationToken cancellationToken);
}
