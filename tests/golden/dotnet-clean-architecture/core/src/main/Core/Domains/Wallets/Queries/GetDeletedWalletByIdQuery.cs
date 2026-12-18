namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;

public sealed record GetDeletedWalletByIdQuery
{
    public Guid? Id { get; init; }
}
