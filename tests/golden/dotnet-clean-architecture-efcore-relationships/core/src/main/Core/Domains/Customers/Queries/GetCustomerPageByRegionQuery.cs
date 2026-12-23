using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;

namespace Io.Example.Diamond.Core.Domains.Customers.Queries;

/// <summary>The Customer records of one Region.</summary>
public sealed record GetCustomerPageByRegionQuery
{
    public Guid? RegionId { get; init; }

    public int? Page { get; init; }

    public int? Size { get; init; }

    public FilterExpression? Filter { get; init; }

    public IReadOnlyList<SortOrder>? Sort { get; init; }
}
