using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;

public sealed class DeleteWalletProvider : IDeleteWalletGateway
{
    private readonly WalletRepository repository;

    public DeleteWalletProvider(WalletRepository repository)
    {
        this.repository = repository;
    }

    public async Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return await repository.SoftDeleteAsync(id, DateTimeOffset.UtcNow, cancellationToken);
    }
}
