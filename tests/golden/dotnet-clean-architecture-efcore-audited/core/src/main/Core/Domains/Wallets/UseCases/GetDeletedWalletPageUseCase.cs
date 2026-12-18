using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class GetDeletedWalletPageUseCase : IGetDeletedWalletPageUseCase
{
    private readonly IGetDeletedWalletPageGateway gateway;

    public GetDeletedWalletPageUseCase(IGetDeletedWalletPageGateway gateway)
    {
        this.gateway = gateway;
    }

    public Task<PageResult<WalletTombstone>> ExecuteAsync(GetDeletedWalletPageQuery query, CancellationToken cancellationToken)
    {
        GetDeletedWalletPageQueryValidator.Validate(query);
        var page = new PageRequest(query.Page ?? PageRequest.DefaultPage, query.Size ?? PageRequest.DefaultSize, query.Sort);
        return gateway.ExecuteAsync(page, query.Filter ?? FilterExpression.Empty, cancellationToken);
    }
}
