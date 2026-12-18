using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;using Io.Github.Jtsato.Walletservice.Core.Commons.Time;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class CreateWalletUseCase : ICreateWalletUseCase
{
    private readonly ICreateWalletGateway gateway;    private readonly IClock clock;

    public CreateWalletUseCase(ICreateWalletGateway gateway, IClock clock)
    {
        this.gateway = gateway;        this.clock = clock;
    }

    public async Task<Wallet> ExecuteAsync(CreateWalletCommand command, CancellationToken cancellationToken)
    {
        CreateWalletCommandValidator.Validate(command);        var now = clock.GetUtcNow();

        var entity = new Wallet
        {
            Id = command.Id!.Value,
            Balance = command.Balance!.Value,            CreatedAt = now,
            UpdatedAt = now,
        };

        return await gateway.ExecuteAsync(entity, cancellationToken);
    }
}
