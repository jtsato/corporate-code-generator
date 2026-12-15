using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class CreateWalletUseCase : ICreateWalletUseCase
{
    private readonly ICreateWalletGateway gateway;

    public CreateWalletUseCase(ICreateWalletGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Wallet> ExecuteAsync(CreateWalletCommand command, CancellationToken cancellationToken)
    {
        CreateWalletCommandValidator.Validate(command);

        var entity = new Wallet
        {
            Id = command.Id!.Value,
            Balance = command.Balance!.Value,
        };

        return await gateway.ExecuteAsync(entity, cancellationToken);
    }
}
