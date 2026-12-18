using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;using Io.Github.Jtsato.Walletservice.Core.Commons.Time;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;

public sealed class DeleteWalletProvider : IDeleteWalletGateway
{
    private readonly WalletRepository repository;    private readonly IClock clock;

    public DeleteWalletProvider(WalletRepository repository, IClock clock)
    {
        this.repository = repository;        this.clock = clock;
    }

    public async Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return await repository.SoftDeleteAsync(id, clock.GetUtcNow(), cancellationToken);
    }
}
