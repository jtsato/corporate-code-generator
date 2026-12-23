using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

public sealed record GetDeletedCustomerPageQuery
{
    public int? Page { get; init; }
    public int? Size { get; init; }
    public FilterExpression? Filter { get; init; }
    public IReadOnlyList<SortOrder>? Sort { get; init; }
}
