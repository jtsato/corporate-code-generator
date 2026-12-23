using Io.Example.Diamond.Core.Domains.Customers.Models;

namespace Io.Example.Diamond.Core.Domains.Customers.Gateways;

public interface IGetCustomerByIdGateway
{
    Task<Customer?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
