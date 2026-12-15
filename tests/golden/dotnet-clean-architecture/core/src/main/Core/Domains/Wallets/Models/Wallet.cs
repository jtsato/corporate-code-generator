namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;

public sealed record Wallet
{
    public required Guid Id { get; init; }
    public required decimal Balance { get; init; }
}
