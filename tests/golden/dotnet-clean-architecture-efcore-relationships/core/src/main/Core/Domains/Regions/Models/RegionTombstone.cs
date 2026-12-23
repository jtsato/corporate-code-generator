namespace Io.Example.Diamond.Core.Domains.Regions.Models;

/// <summary>Payload exposed only by the deleted-record queries.</summary>
public sealed record RegionTombstone
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public required DateTimeOffset DeletedAt { get; init; }
}
