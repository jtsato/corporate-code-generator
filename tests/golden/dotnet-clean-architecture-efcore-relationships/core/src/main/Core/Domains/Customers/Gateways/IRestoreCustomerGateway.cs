namespace Io.Example.Diamond.Core.Domains.Customers.Gateways;

public interface IRestoreCustomerGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
