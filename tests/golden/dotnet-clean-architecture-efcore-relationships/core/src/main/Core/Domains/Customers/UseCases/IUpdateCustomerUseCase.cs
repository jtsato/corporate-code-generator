using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Domains.Customers.Models;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public interface IUpdateCustomerUseCase
{
    Task<Customer> ExecuteAsync(UpdateCustomerCommand command, CancellationToken cancellationToken);
}
