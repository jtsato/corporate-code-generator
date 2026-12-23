using Io.Example.Diamond.Core.Domains.Customers.Models;

namespace Io.Example.Diamond.Core.Domains.Customers.Gateways;

public interface IGetDeletedCustomerByIdGateway
{
    Task<CustomerTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
