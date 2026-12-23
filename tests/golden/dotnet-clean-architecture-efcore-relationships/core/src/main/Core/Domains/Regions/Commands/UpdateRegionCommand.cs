namespace Io.Example.Diamond.Core.Domains.Regions.Commands;

public sealed record UpdateRegionCommand
{
    public Guid? Id { get; init; }
    public string? Name { get; init; }
}
