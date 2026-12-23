using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;

public interface IGetDeletedCustomerByIdGateway
{
    Task<CustomerTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
