using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public interface IUpdateCustomerUseCase
{
    Task<Customer> ExecuteAsync(UpdateCustomerCommand command, CancellationToken cancellationToken);
}
