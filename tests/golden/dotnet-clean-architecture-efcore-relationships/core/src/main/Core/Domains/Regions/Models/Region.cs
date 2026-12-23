namespace Io.Example.Diamond.Core.Domains.Regions.Models;

public sealed record Region
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
}
