namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;

/// <summary>Payload exposed only by the deleted-record queries.</summary>
public sealed record WalletTombstone
{
    public required Guid Id { get; init; }
    public required decimal Balance { get; init; }
    public required DateTimeOffset DeletedAt { get; init; }
}
