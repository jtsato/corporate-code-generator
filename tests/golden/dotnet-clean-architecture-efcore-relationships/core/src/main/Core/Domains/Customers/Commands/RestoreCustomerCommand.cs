namespace Io.Example.Diamond.Core.Domains.Customers.Commands;

public sealed record RestoreCustomerCommand
{
    public Guid? Id { get; init; }
}
