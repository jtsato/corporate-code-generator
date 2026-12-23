namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;

public sealed record RegionEntity
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public DateTimeOffset? DeletedAt { get; set; }
    public string DeletionScope { get; set; } = "ACTIVE";
}
