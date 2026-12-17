using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class DeleteWalletUseCase : IDeleteWalletUseCase
{
    private readonly IDeleteWalletGateway gateway;

    public DeleteWalletUseCase(IDeleteWalletGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task ExecuteAsync(DeleteWalletCommand command, CancellationToken cancellationToken)
    {
        DeleteWalletCommandValidator.Validate(command);

        var deleted = await gateway.ExecuteAsync(command.Id!.Value, cancellationToken);

        if (!deleted)
        {
            throw new NotFoundException("wallet.not-found", "Wallet was not found.");
        }
    }
}
