namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;

public interface IRestoreCustomerGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
