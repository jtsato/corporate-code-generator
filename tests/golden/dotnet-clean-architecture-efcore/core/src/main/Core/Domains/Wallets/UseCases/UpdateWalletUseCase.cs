using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class UpdateWalletUseCase : IUpdateWalletUseCase
{
    private readonly IUpdateWalletGateway gateway;

    public UpdateWalletUseCase(IUpdateWalletGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Wallet> ExecuteAsync(UpdateWalletCommand command, CancellationToken cancellationToken)
    {
        UpdateWalletCommandValidator.Validate(command);

        var entity = new Wallet
        {
            Id = command.Id!.Value,
            Balance = command.Balance!.Value,
        };
        var updated = await gateway.ExecuteAsync(entity, cancellationToken);

        return updated ?? throw new NotFoundException("wallet.not-found", "Wallet was not found.");
    }
}
