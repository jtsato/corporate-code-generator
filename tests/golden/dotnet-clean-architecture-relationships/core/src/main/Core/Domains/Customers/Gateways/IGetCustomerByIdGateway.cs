using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;

public interface IGetCustomerByIdGateway
{
    Task<Customer?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
