namespace Io.Example.Diamond.Core.Domains.Regions.Queries;

public sealed record GetDeletedRegionByIdQuery
{
    public Guid? Id { get; init; }
}
