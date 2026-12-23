namespace Io.Example.Diamond.Core.Domains.Customers.Commands;

public sealed record UpdateCustomerCommand
{
    public Guid? Id { get; init; }
    public string? Name { get; init; }
    public Guid? RegionId { get; init; }
}
