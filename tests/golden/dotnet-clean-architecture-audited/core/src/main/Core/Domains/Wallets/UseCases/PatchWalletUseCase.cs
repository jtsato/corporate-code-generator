using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;using Io.Github.Jtsato.Walletservice.Core.Commons.Time;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class PatchWalletUseCase : IPatchWalletUseCase
{
    private readonly IGetWalletByIdGateway getByIdGateway;

    private readonly IUpdateWalletGateway updateGateway;    private readonly IClock clock;

    public PatchWalletUseCase(IGetWalletByIdGateway getByIdGateway, IUpdateWalletGateway updateGateway, IClock clock)
    {
        this.getByIdGateway = getByIdGateway;
        this.updateGateway = updateGateway;        this.clock = clock;
    }

    public async Task<Wallet> ExecuteAsync(PatchWalletCommand command, CancellationToken cancellationToken)
    {
        PatchWalletCommandValidator.Validate(command);        var updatedAt = clock.GetUtcNow();

        var current = await getByIdGateway.ExecuteAsync(command.Id!.Value, cancellationToken)
            ?? throw new NotFoundException("wallet.not-found", "Wallet was not found.");
        var merged = current with
        {
            Balance = command.BalanceProvided ? command.Balance!.Value : current.Balance,            CreatedAt = null,
            UpdatedAt = updatedAt,
        };
        var updated = await updateGateway.ExecuteAsync(merged, cancellationToken);

        return updated ?? throw new NotFoundException("wallet.not-found", "Wallet was not found.");
    }
}
