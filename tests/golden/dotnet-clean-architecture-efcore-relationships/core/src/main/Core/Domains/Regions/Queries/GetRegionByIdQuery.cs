namespace Io.Example.Diamond.Core.Domains.Regions.Queries;

public sealed record GetRegionByIdQuery
{
    public Guid? Id { get; init; }
}
