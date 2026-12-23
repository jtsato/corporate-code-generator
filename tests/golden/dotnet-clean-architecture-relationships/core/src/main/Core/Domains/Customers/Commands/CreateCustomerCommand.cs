namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;

public sealed record CreateCustomerCommand
{
    public Guid? Id { get; init; }
    public string? Name { get; init; }
    public string? Email { get; init; }
}
