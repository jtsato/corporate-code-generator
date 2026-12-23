using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public interface IGetDeletedCustomerByIdUseCase
{
    Task<CustomerTombstone> ExecuteAsync(GetDeletedCustomerByIdQuery query, CancellationToken cancellationToken);
}
