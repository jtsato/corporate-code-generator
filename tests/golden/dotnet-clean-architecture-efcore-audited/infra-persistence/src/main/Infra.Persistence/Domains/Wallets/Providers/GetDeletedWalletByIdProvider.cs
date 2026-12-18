using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Mappers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;

public sealed class GetDeletedWalletByIdProvider : IGetDeletedWalletByIdGateway
{
    private readonly WalletRepository repository;

    public GetDeletedWalletByIdProvider(WalletRepository repository)
    {
        this.repository = repository;
    }

    public async Task<WalletTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        var entity = await repository.FindDeletedByIdAsync(id, cancellationToken);
        return entity is null ? null : WalletMapper.ToTombstone(entity);
    }
}
