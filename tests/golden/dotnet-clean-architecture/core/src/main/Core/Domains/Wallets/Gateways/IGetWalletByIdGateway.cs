using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;

public interface IGetWalletByIdGateway
{
    Task<Wallet?> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
