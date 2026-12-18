namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;

public sealed record PatchWalletCommand
{
    public Guid? Id { get; init; }

    public decimal? Balance { get; init; }

    public bool BalanceProvided { get; init; }
}
