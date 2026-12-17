using System.Collections.Concurrent;
using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

public sealed class WalletRepository
{
    private readonly ConcurrentDictionary<Guid, Slot> slots = new();

    private long sequence;

    public Task<WalletEntity> AddAsync(WalletEntity entity, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<WalletEntity>(cancellationToken);
        }

        if (!slots.TryAdd(entity.Id, new Slot(Interlocked.Increment(ref sequence), entity)))
        {
            return Task.FromException<WalletEntity>(new InvalidOperationException("Wallet already exists."));
        }

        return Task.FromResult(entity);
    }

    public Task<WalletEntity?> ReplaceAsync(WalletEntity entity, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<WalletEntity?>(cancellationToken);
        }

        var id = entity.Id;

        // The slot keeps its sequence, so an update never moves the entity in the page order.
        while (slots.TryGetValue(id, out var current))
        {
            if (slots.TryUpdate(id, current with { Entity = entity }, current))
            {
                return Task.FromResult<WalletEntity?>(entity);
            }
        }

        return Task.FromResult<WalletEntity?>(null);
    }

    public Task<bool> RemoveAsync(Guid id, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<bool>(cancellationToken);
        }

        return Task.FromResult(slots.TryRemove(id, out _));
    }

    public Task<WalletEntity?> FindByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<WalletEntity?>(cancellationToken);
        }

        return Task.FromResult(slots.TryGetValue(id, out var slot) ? slot.Entity : null);
    }

    public Task<PageResult<WalletEntity>> FindPageAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(page);
        ArgumentNullException.ThrowIfNull(filter);

        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<PageResult<WalletEntity>>(cancellationToken);
        }

        var matches = slots.Values
            .OrderBy(slot => slot.Sequence)
            .Select(slot => slot.Entity)
            .Where(entity => filter.Conditions.All(condition => InMemoryFilter.Matches(condition, ValueOf(entity, condition.Field))))
            .ToList();
        IReadOnlyList<WalletEntity> items = page.Offset >= matches.Count
            ? []
            : [.. matches.Skip((int)page.Offset).Take(page.Size)];

        return Task.FromResult(new PageResult<WalletEntity>(items, page.Page, page.Size, matches.Count));
    }

    private static object? ValueOf(WalletEntity entity, string field)
    {
        return field switch
        {
            "id" => entity.Id,
            "balance" => entity.Balance,
            _ => throw new InvalidOperationException("Unknown filter field."),
        };
    }

    private sealed record Slot(long Sequence, WalletEntity Entity);
}
