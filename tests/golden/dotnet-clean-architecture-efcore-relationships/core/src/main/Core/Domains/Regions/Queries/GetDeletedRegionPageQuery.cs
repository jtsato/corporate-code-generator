using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;

namespace Io.Example.Diamond.Core.Domains.Regions.Queries;

public sealed record GetDeletedRegionPageQuery
{
    public int? Page { get; init; }
    public int? Size { get; init; }
    public FilterExpression? Filter { get; init; }
    public IReadOnlyList<SortOrder>? Sort { get; init; }
}
