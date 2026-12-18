using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public interface IRestoreWalletUseCase
{
    Task ExecuteAsync(RestoreWalletCommand command, CancellationToken cancellationToken);
}
