using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;

public sealed record GetWalletPageQuery
{
    public int? Page { get; init; }

    public int? Size { get; init; }

    public FilterExpression? Filter { get; init; }

    public IReadOnlyList<SortOrder>? Sort { get; init; }
}
