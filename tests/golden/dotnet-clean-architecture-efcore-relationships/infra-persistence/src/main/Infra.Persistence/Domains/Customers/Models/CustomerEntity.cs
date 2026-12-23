namespace Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;

public sealed record CustomerEntity
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public required Guid RegionId { get; init; }
    public DateTimeOffset? CreatedAt { get; set; }
    public DateTimeOffset? UpdatedAt { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
    public string DeletionScope { get; set; } = "ACTIVE";
}
