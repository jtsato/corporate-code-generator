namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;

public sealed record RestoreWalletCommand
{
    public Guid? Id { get; init; }
}
