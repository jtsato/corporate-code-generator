namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;

public sealed record DeleteCustomerCommand
{
    public Guid? Id { get; init; }
}
