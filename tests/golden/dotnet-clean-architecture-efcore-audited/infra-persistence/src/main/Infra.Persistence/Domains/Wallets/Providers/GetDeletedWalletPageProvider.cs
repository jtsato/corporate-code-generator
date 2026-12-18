using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Mappers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;

public sealed class GetDeletedWalletPageProvider : IGetDeletedWalletPageGateway
{
    private readonly WalletRepository repository;

    public GetDeletedWalletPageProvider(WalletRepository repository)
    {
        this.repository = repository;
    }

    public async Task<PageResult<WalletTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        var result = await repository.FindDeletedPageAsync(page, filter, cancellationToken);
        return new PageResult<WalletTombstone>(result.Items.Select(WalletMapper.ToTombstone).ToList(), result.Page, result.Size, result.TotalItems);
    }
}
