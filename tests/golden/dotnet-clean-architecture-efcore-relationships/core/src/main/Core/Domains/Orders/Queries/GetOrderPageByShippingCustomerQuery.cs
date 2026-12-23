using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;

namespace Io.Example.Diamond.Core.Domains.Orders.Queries;

/// <summary>The Order records of one Customer.</summary>
public sealed record GetOrderPageByShippingCustomerQuery
{
    public Guid? ShippingCustomerId { get; init; }

    public int? Page { get; init; }

    public int? Size { get; init; }

    public FilterExpression? Filter { get; init; }

    public IReadOnlyList<SortOrder>? Sort { get; init; }
}
