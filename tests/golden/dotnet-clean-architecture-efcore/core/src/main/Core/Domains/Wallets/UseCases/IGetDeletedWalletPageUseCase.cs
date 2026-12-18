using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public interface IGetDeletedWalletPageUseCase
{
    Task<PageResult<WalletTombstone>> ExecuteAsync(GetDeletedWalletPageQuery query, CancellationToken cancellationToken);
}
