namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;

public sealed record CreateWalletCommand
{
    public Guid? Id { get; init; }
    public decimal? Balance { get; init; }
}
