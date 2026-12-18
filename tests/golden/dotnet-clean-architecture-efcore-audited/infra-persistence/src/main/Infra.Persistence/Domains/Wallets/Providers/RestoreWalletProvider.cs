using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;

public sealed class RestoreWalletProvider : IRestoreWalletGateway
{
    private readonly WalletRepository repository;

    public RestoreWalletProvider(WalletRepository repository)
    {
        this.repository = repository;
    }

    public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken) =>
        repository.RestoreAsync(id, cancellationToken);
}
