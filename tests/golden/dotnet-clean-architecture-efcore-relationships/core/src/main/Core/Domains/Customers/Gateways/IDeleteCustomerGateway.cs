namespace Io.Example.Diamond.Core.Domains.Customers.Gateways;

public interface IDeleteCustomerGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
