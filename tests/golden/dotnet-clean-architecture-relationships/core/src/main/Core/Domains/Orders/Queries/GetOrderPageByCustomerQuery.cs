using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;

/// <summary>The Order records of one Customer.</summary>
public sealed record GetOrderPageByCustomerQuery
{
    public Guid? CustomerId { get; init; }

    public int? Page { get; init; }

    public int? Size { get; init; }

    public FilterExpression? Filter { get; init; }

    public IReadOnlyList<SortOrder>? Sort { get; init; }
}
