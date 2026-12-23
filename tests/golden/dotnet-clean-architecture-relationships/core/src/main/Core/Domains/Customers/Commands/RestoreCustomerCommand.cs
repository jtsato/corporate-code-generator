namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;

public sealed record RestoreCustomerCommand
{
    public Guid? Id { get; init; }
}
