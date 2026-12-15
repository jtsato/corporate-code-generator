using System.Collections.Concurrent;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

public sealed class WalletRepository
{
    private readonly ConcurrentDictionary<Guid, WalletEntity> entities = new();

    public Task<WalletEntity> AddAsync(WalletEntity entity, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<WalletEntity>(cancellationToken);
        }

        if (!entities.TryAdd(entity.Id, entity))
        {
            return Task.FromException<WalletEntity>(new InvalidOperationException("Wallet already exists."));
        }

        return Task.FromResult(entity);
    }

    public Task<WalletEntity?> FindByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<WalletEntity?>(cancellationToken);
        }

        return Task.FromResult(entities.TryGetValue(id, out var entity) ? entity : null);
    }
}
