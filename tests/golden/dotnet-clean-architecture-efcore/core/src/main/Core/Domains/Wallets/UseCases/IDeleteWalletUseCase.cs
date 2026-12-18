using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public interface IDeleteWalletUseCase
{
    Task ExecuteAsync(DeleteWalletCommand command, CancellationToken cancellationToken);
}
