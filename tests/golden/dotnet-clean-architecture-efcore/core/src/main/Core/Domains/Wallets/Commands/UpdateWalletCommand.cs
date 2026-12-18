namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;

public sealed record UpdateWalletCommand
{
    public Guid? Id { get; init; }
    public decimal? Balance { get; init; }
}
