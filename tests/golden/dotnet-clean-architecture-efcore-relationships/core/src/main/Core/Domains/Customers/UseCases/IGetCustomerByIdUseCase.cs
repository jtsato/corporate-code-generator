using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public interface IGetCustomerByIdUseCase
{
    Task<Customer> ExecuteAsync(GetCustomerByIdQuery query, CancellationToken cancellationToken);
}
