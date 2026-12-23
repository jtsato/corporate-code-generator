using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public interface ICreateCustomerUseCase
{
    Task<Customer> ExecuteAsync(CreateCustomerCommand command, CancellationToken cancellationToken);
}
