namespace Io.Example.Diamond.Core.Domains.Customers.Commands;

public sealed record PatchCustomerCommand
{
    public Guid? Id { get; init; }

    public string? Name { get; init; }

    public bool NameProvided { get; init; }

    public Guid? RegionId { get; init; }

    public bool RegionIdProvided { get; init; }
}
