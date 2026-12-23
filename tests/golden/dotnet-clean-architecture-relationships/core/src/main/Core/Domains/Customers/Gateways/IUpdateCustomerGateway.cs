using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;

public interface IUpdateCustomerGateway
{
    Task<Customer?> ExecuteAsync(Customer entity, CancellationToken cancellationToken);
}
