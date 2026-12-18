using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;using Io.Github.Jtsato.Walletservice.Core.Commons.Time;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class UpdateWalletUseCase : IUpdateWalletUseCase
{
    private readonly IUpdateWalletGateway gateway;    private readonly IClock clock;

    public UpdateWalletUseCase(IUpdateWalletGateway gateway, IClock clock)
    {
        this.gateway = gateway;        this.clock = clock;
    }

    public async Task<Wallet> ExecuteAsync(UpdateWalletCommand command, CancellationToken cancellationToken)
    {
        UpdateWalletCommandValidator.Validate(command);        var updatedAt = clock.GetUtcNow();

        var entity = new Wallet
        {
            Id = command.Id!.Value,
            Balance = command.Balance!.Value,            CreatedAt = null,
            UpdatedAt = updatedAt,
        };
        var updated = await gateway.ExecuteAsync(entity, cancellationToken);

        return updated ?? throw new NotFoundException("wallet.not-found", "Wallet was not found.");
    }
}
