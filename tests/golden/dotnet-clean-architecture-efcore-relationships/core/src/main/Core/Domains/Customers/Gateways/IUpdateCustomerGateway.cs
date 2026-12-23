using Io.Example.Diamond.Core.Domains.Customers.Models;

namespace Io.Example.Diamond.Core.Domains.Customers.Gateways;

public interface IUpdateCustomerGateway
{
    Task<Customer?> ExecuteAsync(Customer entity, CancellationToken cancellationToken);
}
