using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Domains.Customers.Models;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public interface ICreateCustomerUseCase
{
    Task<Customer> ExecuteAsync(CreateCustomerCommand command, CancellationToken cancellationToken);
}
