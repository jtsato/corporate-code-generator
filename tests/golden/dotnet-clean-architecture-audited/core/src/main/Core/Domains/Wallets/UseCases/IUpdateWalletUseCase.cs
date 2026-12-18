using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public interface IUpdateWalletUseCase
{
    Task<Wallet> ExecuteAsync(UpdateWalletCommand command, CancellationToken cancellationToken);
}
