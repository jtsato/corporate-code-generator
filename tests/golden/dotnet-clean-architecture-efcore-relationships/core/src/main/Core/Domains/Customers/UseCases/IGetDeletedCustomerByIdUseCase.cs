using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public interface IGetDeletedCustomerByIdUseCase
{
    Task<CustomerTombstone> ExecuteAsync(GetDeletedCustomerByIdQuery query, CancellationToken cancellationToken);
}
