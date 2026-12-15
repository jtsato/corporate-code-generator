using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;

public interface ICreateWalletGateway
{
    Task<Wallet> ExecuteAsync(Wallet entity, CancellationToken cancellationToken);
}
