namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;

public sealed record WalletEntity
{
    public required Guid Id { get; init; }
    public required decimal Balance { get; init; }
    public DateTimeOffset? CreatedAt { get; set; }
    public DateTimeOffset? UpdatedAt { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
    public string DeletionScope { get; set; } = "ACTIVE";
}
