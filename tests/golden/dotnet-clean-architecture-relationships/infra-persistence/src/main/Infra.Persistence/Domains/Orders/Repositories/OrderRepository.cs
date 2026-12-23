using System.Collections.Concurrent;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Sorting;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;

public sealed class OrderRepository
{
    private readonly ConcurrentDictionary<Guid, Slot> slots = new();

    // Every write takes this gate, so the uniqueness check and the write happen together (ADR-114).
    private readonly object gate = new();

    private long sequence;

    public Task<OrderEntity> AddAsync(OrderEntity entity, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<OrderEntity>(cancellationToken);
        }

        lock (gate)
        {
            var violations = ConflictsOf(entity, replacing: false);

            if (violations.Count > 0)
            {
                return Task.FromException<OrderEntity>(Conflict(violations));
            }

            slots[entity.Id] = new Slot(Interlocked.Increment(ref sequence), entity);
        }

        return Task.FromResult(entity);
    }

    public Task<OrderEntity?> ReplaceAsync(OrderEntity entity, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<OrderEntity?>(cancellationToken);
        }

        lock (gate)
        {
            if (!slots.TryGetValue(entity.Id, out var current) || current.Entity.DeletedAt is not null)
            {
                return Task.FromResult<OrderEntity?>(null);
            }

            var violations = ConflictsOf(entity, replacing: true);

            if (violations.Count > 0)
            {
                return Task.FromException<OrderEntity?>(Conflict(violations));
            }

            // The slot keeps its sequence, so an update never moves the entity in the page order.
            slots[entity.Id] = current with { Entity = entity };

            return Task.FromResult<OrderEntity?>(entity);
        }
    }

    public Task<bool> SoftDeleteAsync(Guid id, DateTimeOffset deletedAt, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<bool>(cancellationToken);
        }

        lock (gate)
        {
            if (!slots.TryGetValue(id, out var current) || current.Entity.DeletedAt is not null)
            {
                return Task.FromResult(false);
            }

            current.Entity.DeletedAt = deletedAt;
            current.Entity.DeletionScope = id.ToString();
            return Task.FromResult(true);
        }
    }

    public Task<bool> RestoreAsync(Guid id, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<bool>(cancellationToken);
        }

        lock (gate)
        {
            if (!slots.TryGetValue(id, out var current))
            {
                return Task.FromResult(false);
            }

            if (current.Entity.DeletedAt is null)
            {
                return Task.FromException<bool>(Conflict([new FieldViolation("id", "common.conflict.value.duplicate", "Value is already in use.")]));
            }

            var violations = ConflictsOf(current.Entity, replacing: true);
            if (violations.Count > 0)
            {
                return Task.FromException<bool>(Conflict(violations));
            }

            current.Entity.DeletedAt = null;
            current.Entity.DeletionScope = "ACTIVE";
            return Task.FromResult(true);
        }
    }

    public Task<OrderEntity?> FindByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<OrderEntity?>(cancellationToken);
        }

        return Task.FromResult(slots.TryGetValue(id, out var slot) && slot.Entity.DeletedAt is null ? slot.Entity : null);
    }

    public Task<OrderEntity?> FindDeletedByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<OrderEntity?>(cancellationToken);
        }

        return Task.FromResult(slots.TryGetValue(id, out var slot) && slot.Entity.DeletedAt is not null ? slot.Entity : null);
    }

    public Task<bool> ExistsActiveByCustomerIdAsync(Guid id, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<bool>(cancellationToken);
        }

        return Task.FromResult(slots.Values.Any(slot => slot.Entity.DeletedAt is null && slot.Entity.CustomerId == id));
    }

    public Task<PageResult<OrderEntity>> FindPageAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(page);
        ArgumentNullException.ThrowIfNull(filter);

        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<PageResult<OrderEntity>>(cancellationToken);
        }

        var matches = slots.Values
            .OrderBy(slot => slot.Sequence)
            .Select(slot => slot.Entity)
            .Where(entity => entity.DeletedAt is null)
            .Where(entity => filter.Conditions.All(condition => InMemoryFilter.Matches(condition, ValueOf(entity, condition.Field))))
            .ToList();
        IReadOnlyList<OrderEntity> items = page.Offset >= matches.Count
            ? []
            : [.. Sorted(matches, page.Sort).Skip((int)page.Offset).Take(page.Size)];

        return Task.FromResult(new PageResult<OrderEntity>(items, page.Page, page.Size, matches.Count));
    }

    public Task<PageResult<OrderEntity>> FindDeletedPageAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(page);
        ArgumentNullException.ThrowIfNull(filter);

        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<PageResult<OrderEntity>>(cancellationToken);
        }

        var matches = slots.Values
            .OrderBy(slot => slot.Sequence)
            .Select(slot => slot.Entity)
            .Where(entity => entity.DeletedAt is not null)
            .Where(entity => filter.Conditions.All(condition => InMemoryFilter.Matches(condition, ValueOf(entity, condition.Field))))
            .ToList();
        IReadOnlyList<OrderEntity> items = page.Offset >= matches.Count
            ? []
            : [.. Sorted(matches, page.Sort).Skip((int)page.Offset).Take(page.Size)];

        return Task.FromResult(new PageResult<OrderEntity>(items, page.Page, page.Size, matches.Count));
    }

    // The matches are already in insertion order and Order is stable, so equal sort keys keep that order.
    private static IEnumerable<OrderEntity> Sorted(List<OrderEntity> matches, IReadOnlyList<SortOrder> sort)
    {
        if (sort.Count == 0)
        {
            return matches;
        }

        return matches
            .Select(entity => (Entity: entity, Keys: sort.Select(order => ValueOf(entity, order.Field)).ToArray()))
            .Order(Comparer<(OrderEntity Entity, object?[] Keys)>.Create((left, right) => CompareKeys(left.Keys, right.Keys, sort)))
            .Select(item => item.Entity);
    }

    private static int CompareKeys(object?[] left, object?[] right, IReadOnlyList<SortOrder> sort)
    {
        for (var index = 0; index < sort.Count; index++)
        {
            var result = InMemorySort.Compare(left[index], right[index], sort[index].Direction);

            if (result != 0)
            {
                return result;
            }
        }

        return 0;
    }

    // The candidate is compared with every other stored entity; a replacement leaves its own entry out.
    private List<FieldViolation> ConflictsOf(OrderEntity candidate, bool replacing)
    {
        var others = slots.Values
            .Select(slot => slot.Entity)
            .Where(other => !replacing || other.Id != candidate.Id)
            .ToList();
        var activeOthers = others.Where(other => other.DeletedAt is null).ToList();
        var violations = new List<FieldViolation>();

        if (others.Any(other => other.Id == candidate.Id))
        {
            Report(violations, "id");
        }

        return violations;
    }

    private static void Report(List<FieldViolation> violations, params string[] fields)
    {
        foreach (var field in fields.Where(field => violations.TrueForAll(violation => violation.Field != field)))
        {
            violations.Add(new FieldViolation(field, "common.conflict.value.duplicate", "Value is already in use."));
        }
    }

    private static ConflictException Conflict(List<FieldViolation> violations)
    {
        return new ConflictException("order.already-exists", "Order already exists.", violations);
    }

    private static object? ValueOf(OrderEntity entity, string field)
    {
        return field switch
        {
            "id" => entity.Id,
            "total" => entity.Total,
            "status" => entity.Status,
            "customerId" => entity.CustomerId,
            _ => throw new InvalidOperationException("Unknown field."),
        };
    }

    private sealed record Slot(long Sequence, OrderEntity Entity);
}
