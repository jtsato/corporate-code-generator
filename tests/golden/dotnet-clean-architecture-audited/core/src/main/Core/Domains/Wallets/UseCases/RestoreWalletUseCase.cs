using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class RestoreWalletUseCase : IRestoreWalletUseCase
{
    private readonly IRestoreWalletGateway gateway;

    public RestoreWalletUseCase(IRestoreWalletGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task ExecuteAsync(RestoreWalletCommand command, CancellationToken cancellationToken)
    {
        RestoreWalletCommandValidator.Validate(command);

        if (!await gateway.ExecuteAsync(command.Id!.Value, cancellationToken))
        {
            throw new NotFoundException("wallet.not-found", "Wallet was not found.");
        }
    }
}
