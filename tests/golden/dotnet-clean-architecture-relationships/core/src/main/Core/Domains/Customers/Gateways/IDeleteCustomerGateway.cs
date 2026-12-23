namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;

public interface IDeleteCustomerGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
