namespace Io.Example.Diamond.Core.Domains.Regions.Commands;

public sealed record RestoreRegionCommand
{
    public Guid? Id { get; init; }
}
