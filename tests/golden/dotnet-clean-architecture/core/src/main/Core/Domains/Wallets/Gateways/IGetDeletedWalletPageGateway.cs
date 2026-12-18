using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;

public interface IGetDeletedWalletPageGateway
{
    Task<PageResult<WalletTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken);
}
