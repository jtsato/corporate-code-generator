namespace Io.Example.Diamond.Core.Domains.Customers.Models;

public sealed record Customer
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public required Guid RegionId { get; init; }
    public DateTimeOffset? CreatedAt { get; init; }
    public DateTimeOffset? UpdatedAt { get; init; }
}
