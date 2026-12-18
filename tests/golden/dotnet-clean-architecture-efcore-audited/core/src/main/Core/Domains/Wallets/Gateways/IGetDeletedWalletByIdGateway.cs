using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;

public interface IGetDeletedWalletByIdGateway
{
    Task<WalletTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
