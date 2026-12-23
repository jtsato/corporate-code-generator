using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;

namespace Io.Example.Diamond.Core.Domains.Customers.Queries;

public sealed record GetDeletedCustomerPageQuery
{
    public int? Page { get; init; }
    public int? Size { get; init; }
    public FilterExpression? Filter { get; init; }
    public IReadOnlyList<SortOrder>? Sort { get; init; }
}
