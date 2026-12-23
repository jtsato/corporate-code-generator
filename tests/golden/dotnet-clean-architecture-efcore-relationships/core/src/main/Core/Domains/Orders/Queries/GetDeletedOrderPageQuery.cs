using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;

namespace Io.Example.Diamond.Core.Domains.Orders.Queries;

public sealed record GetDeletedOrderPageQuery
{
    public int? Page { get; init; }
    public int? Size { get; init; }
    public FilterExpression? Filter { get; init; }
    public IReadOnlyList<SortOrder>? Sort { get; init; }
}
