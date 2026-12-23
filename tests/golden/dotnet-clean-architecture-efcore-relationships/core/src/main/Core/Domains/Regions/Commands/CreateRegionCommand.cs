namespace Io.Example.Diamond.Core.Domains.Regions.Commands;

public sealed record CreateRegionCommand
{
    public Guid? Id { get; init; }
    public string? Name { get; init; }
}
