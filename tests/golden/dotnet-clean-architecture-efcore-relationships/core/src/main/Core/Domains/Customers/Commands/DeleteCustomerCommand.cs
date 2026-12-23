namespace Io.Example.Diamond.Core.Domains.Customers.Commands;

public sealed record DeleteCustomerCommand
{
    public Guid? Id { get; init; }
}
