namespace Io.Example.Diamond.Core.Domains.Regions.Commands;

public sealed record PatchRegionCommand
{
    public Guid? Id { get; init; }

    public string? Name { get; init; }

    public bool NameProvided { get; init; }
}
