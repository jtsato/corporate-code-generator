using System.Collections.Concurrent;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Sorting;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;

public sealed class CustomerRepository
{
    private readonly ConcurrentDictionary<Guid, Slot> slots = new();

    // Every write takes this gate, so the uniqueness check and the write happen together (ADR-114).
    private readonly object gate = new();

    private long sequence;

    public Task<CustomerEntity> AddAsync(CustomerEntity entity, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<CustomerEntity>(cancellationToken);
        }

        lock (gate)
        {
            var violations = ConflictsOf(entity, replacing: false);

            if (violations.Count > 0)
            {
                return Task.FromException<CustomerEntity>(Conflict(violations));
            }

            slots[entity.Id] = new Slot(Interlocked.Increment(ref sequence), entity);
        }

        return Task.FromResult(entity);
    }

    public Task<CustomerEntity?> ReplaceAsync(CustomerEntity entity, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<CustomerEntity?>(cancellationToken);
        }

        lock (gate)
        {
            if (!slots.TryGetValue(entity.Id, out var current) || current.Entity.DeletedAt is not null)
            {
                return Task.FromResult<CustomerEntity?>(null);
            }

            var violations = ConflictsOf(entity, replacing: true);

            if (violations.Count > 0)
            {
                return Task.FromException<CustomerEntity?>(Conflict(violations));
            }

            // The slot keeps its sequence, so an update never moves the entity in the page order.
            slots[entity.Id] = current with { Entity = entity };

            return Task.FromResult<CustomerEntity?>(entity);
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

    public Task<CustomerEntity?> FindByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<CustomerEntity?>(cancellationToken);
        }

        return Task.FromResult(slots.TryGetValue(id, out var slot) && slot.Entity.DeletedAt is null ? slot.Entity : null);
    }

    public Task<CustomerEntity?> FindDeletedByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<CustomerEntity?>(cancellationToken);
        }

        return Task.FromResult(slots.TryGetValue(id, out var slot) && slot.Entity.DeletedAt is not null ? slot.Entity : null);
    }

    public Task<PageResult<CustomerEntity>> FindPageAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(page);
        ArgumentNullException.ThrowIfNull(filter);

        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<PageResult<CustomerEntity>>(cancellationToken);
        }

        var matches = slots.Values
            .OrderBy(slot => slot.Sequence)
            .Select(slot => slot.Entity)
            .Where(entity => entity.DeletedAt is null)
            .Where(entity => filter.Conditions.All(condition => InMemoryFilter.Matches(condition, ValueOf(entity, condition.Field))))
            .ToList();
        IReadOnlyList<CustomerEntity> items = page.Offset >= matches.Count
            ? []
            : [.. Sorted(matches, page.Sort).Skip((int)page.Offset).Take(page.Size)];

        return Task.FromResult(new PageResult<CustomerEntity>(items, page.Page, page.Size, matches.Count));
    }

    public Task<PageResult<CustomerEntity>> FindDeletedPageAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(page);
        ArgumentNullException.ThrowIfNull(filter);

        if (cancellationToken.IsCancellationRequested)
        {
            return Task.FromCanceled<PageResult<CustomerEntity>>(cancellationToken);
        }

        var matches = slots.Values
            .OrderBy(slot => slot.Sequence)
            .Select(slot => slot.Entity)
            .Where(entity => entity.DeletedAt is not null)
            .Where(entity => filter.Conditions.All(condition => InMemoryFilter.Matches(condition, ValueOf(entity, condition.Field))))
            .ToList();
        IReadOnlyList<CustomerEntity> items = page.Offset >= matches.Count
            ? []
            : [.. Sorted(matches, page.Sort).Skip((int)page.Offset).Take(page.Size)];

        return Task.FromResult(new PageResult<CustomerEntity>(items, page.Page, page.Size, matches.Count));
    }

    // The matches are already in insertion order and Order is stable, so equal sort keys keep that order.
    private static IEnumerable<CustomerEntity> Sorted(List<CustomerEntity> matches, IReadOnlyList<SortOrder> sort)
    {
        if (sort.Count == 0)
        {
            return matches;
        }

        return matches
            .Select(entity => (Entity: entity, Keys: sort.Select(order => ValueOf(entity, order.Field)).ToArray()))
            .Order(Comparer<(CustomerEntity Entity, object?[] Keys)>.Create((left, right) => CompareKeys(left.Keys, right.Keys, sort)))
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
    private List<FieldViolation> ConflictsOf(CustomerEntity candidate, bool replacing)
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
        return new ConflictException("customer.already-exists", "Customer already exists.", violations);
    }

    private static object? ValueOf(CustomerEntity entity, string field)
    {
        return field switch
        {
            "id" => entity.Id,
            "name" => entity.Name,
            "email" => entity.Email,
            _ => throw new InvalidOperationException("Unknown field."),
        };
    }

    private sealed record Slot(long Sequence, CustomerEntity Entity);
}
