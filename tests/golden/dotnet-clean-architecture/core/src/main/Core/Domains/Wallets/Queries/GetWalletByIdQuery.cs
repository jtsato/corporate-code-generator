namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;

public sealed record GetWalletByIdQuery
{
    public Guid? Id { get; init; }
}
