namespace Io.Example.Diamond.Core.Domains.Regions.Commands;

public sealed record DeleteRegionCommand
{
    public Guid? Id { get; init; }
}
