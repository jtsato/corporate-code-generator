using System.Data.Common;
using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;

public sealed class OrderRepository(global::Io.Example.Diamond.Infra.Persistence.Database.ApplicationDbContext context)
{
    private readonly DbSet<OrderEntity> entities = context.Set<OrderEntity>();

    public async Task<OrderEntity> AddAsync(OrderEntity entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);
        cancellationToken.ThrowIfCancellationRequested();
        await EnsureNoConflictAsync(entity, false, cancellationToken);
        await entities.AddAsync(entity, cancellationToken);
        await SaveAsync(cancellationToken);
        return entity;
    }

    public async Task<OrderEntity?> ReplaceAsync(OrderEntity entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);
        cancellationToken.ThrowIfCancellationRequested();
        var current = await entities.SingleOrDefaultAsync(value => value.Id == entity.Id && value.DeletedAt == null, cancellationToken);
        if (current is null) return null;
        await EnsureNoConflictAsync(entity, true, cancellationToken);
        context.Entry(current).CurrentValues.SetValues(entity);
        await SaveAsync(cancellationToken);
        return entity;
    }

    public async Task<bool> SoftDeleteAsync(Guid id, DateTimeOffset deletedAt, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var current = await entities.SingleOrDefaultAsync(value => value.Id == id, cancellationToken);
        if (current is null || current.DeletedAt is not null) return false;
        current.DeletedAt = deletedAt;
        current.DeletionScope = id.ToString()!;
        await context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> RestoreAsync(Guid id, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var current = await entities.SingleOrDefaultAsync(value => value.Id == id, cancellationToken);
        if (current is null) return false;
        if (current.DeletedAt is null)
            throw Conflict([new FieldViolation("id", "common.conflict.value.duplicate", "Value is already in use.")]);

        await EnsureNoConflictAsync(current, true, cancellationToken);
        current.DeletedAt = null;
        current.DeletionScope = "ACTIVE";
        await SaveAsync(cancellationToken);
        return true;
    }

    public Task<OrderEntity?> FindByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        return entities.AsNoTracking().SingleOrDefaultAsync(value => value.Id == id && value.DeletedAt == null, cancellationToken);
    }

    public Task<OrderEntity?> FindDeletedByIdAsync(Guid id, CancellationToken cancellationToken)
    {
        return entities.AsNoTracking().SingleOrDefaultAsync(value => value.Id == id && value.DeletedAt != null, cancellationToken);
    }

    public Task<bool> ExistsActiveByBillingCustomerIdAsync(Guid id, CancellationToken cancellationToken)
    {
        return entities.AsNoTracking().AnyAsync(value => value.BillingCustomerId == id && value.DeletedAt == null, cancellationToken);
    }

    public Task<bool> ExistsActiveByShippingCustomerIdAsync(Guid id, CancellationToken cancellationToken)
    {
        return entities.AsNoTracking().AnyAsync(value => value.ShippingCustomerId == id && value.DeletedAt == null, cancellationToken);
    }

    public Task<bool> ExistsActiveByRegionIdAsync(Guid id, CancellationToken cancellationToken)
    {
        return entities.AsNoTracking().AnyAsync(value => value.RegionId == id && value.DeletedAt == null, cancellationToken);
    }

    /// <summary>
    /// Locks the rows until the transaction ends, in ascending order, so no two
    /// transactions can wait for each other. SQLite has no row locks: its
    /// transaction already keeps every other writer out.
    /// </summary>
    public async Task LockAsync(IReadOnlyCollection<Guid?> ids, CancellationToken cancellationToken)
    {
        if (!context.Database.IsNpgsql()) return;

        foreach (var id in ids.OfType<Guid>().Distinct().Order())
            await entities.FromSql($"""SELECT * FROM "orders" WHERE "Id" = {id} FOR UPDATE""").AsNoTracking().ToListAsync(cancellationToken);
    }

    public async Task<PageResult<OrderEntity>> FindPageAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(page);
        ArgumentNullException.ThrowIfNull(filter);
        cancellationToken.ThrowIfCancellationRequested();

        IQueryable<OrderEntity> query = entities.AsNoTracking().Where(value => value.DeletedAt == null);
        foreach (var condition in filter.Conditions) query = ApplyFilter(query, condition);

        var totalItems = await query.LongCountAsync(cancellationToken);
        query = ApplySort(query, page.Sort);
        var items = page.Offset >= totalItems ? [] : await query.Skip((int)page.Offset).Take(page.Size).ToListAsync(cancellationToken);
        return new PageResult<OrderEntity>(items, page.Page, page.Size, totalItems);
    }

    public async Task<PageResult<OrderEntity>> FindDeletedPageAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(page);
        ArgumentNullException.ThrowIfNull(filter);
        cancellationToken.ThrowIfCancellationRequested();

        IQueryable<OrderEntity> query = entities.AsNoTracking().Where(value => value.DeletedAt != null);
        foreach (var condition in filter.Conditions) query = ApplyFilter(query, condition);

        var totalItems = await query.LongCountAsync(cancellationToken);
        query = ApplySort(query, page.Sort);
        var items = page.Offset >= totalItems ? [] : await query.Skip((int)page.Offset).Take(page.Size).ToListAsync(cancellationToken);
        return new PageResult<OrderEntity>(items, page.Page, page.Size, totalItems);
    }

    private async Task EnsureNoConflictAsync(OrderEntity candidate, bool replacing, CancellationToken cancellationToken)
    {
        var allOthers = entities.AsNoTracking()
            .Where(value => !replacing || value.Id != candidate.Id);
        var others = allOthers.Where(value => value.DeletedAt == null);
        var violations = new List<FieldViolation>();

        if (await allOthers.AnyAsync(value => value.Id == candidate.Id, cancellationToken))
            Report(violations, "id");

        if (violations.Count > 0) throw Conflict(violations);
    }

    private async Task SaveAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        // 23505, a unique violation: another request stored the value after the check. Any other failure is not a conflict.
        catch (DbUpdateException exception) when (exception.InnerException is DbException { SqlState: "23505" })
        {
            throw Conflict(new[] { "id" }.Select(field =>
                new FieldViolation(field, "common.conflict.value.duplicate", "Value is already in use.")).ToList());
        }
    }

    private static void Report(List<FieldViolation> violations, params string[] fields)
    {
        foreach (var field in fields.Where(field => violations.TrueForAll(violation => violation.Field != field)))
            violations.Add(new FieldViolation(field, "common.conflict.value.duplicate", "Value is already in use."));
    }

    private static ConflictException Conflict(List<FieldViolation> violations) =>
        new("order.already-exists", "Order already exists.", violations);

    private static IQueryable<OrderEntity> ApplyFilter(IQueryable<OrderEntity> query, FilterCondition condition)
    {
        return condition.Field switch
        {

            "id" => ApplyFilter(query, condition, value => value.Id),

            "total" => ApplyFilter(query, condition, value => value.Total),

            "billingCustomerId" => ApplyFilter(query, condition, value => value.BillingCustomerId),

            "shippingCustomerId" => ApplyFilter(query, condition, value => value.ShippingCustomerId),

            "regionId" => ApplyFilter(query, condition, value => value.RegionId),

            _ => throw new InvalidOperationException("Unknown field."),
        };
    }

    private static IQueryable<OrderEntity> ApplyFilter<TValue>(
        IQueryable<OrderEntity> query,
        FilterCondition condition,
        Expression<Func<OrderEntity, TValue>> selector)
    {
        RequireOperands(condition);
        var nullable = CanBeNull(typeof(TValue));
        var member = selector.Body;
        var parameter = selector.Parameters[0];

        if (condition.Operator == FilterOperator.IsNull)
            return nullable
                ? query.Where(Expression.Lambda<Func<OrderEntity, bool>>(
                    Expression.Equal(member, Expression.Constant(null, typeof(TValue))), parameter))
                : query.Where(_ => false);

        if (condition.Operator == FilterOperator.IsNotNull)
            return nullable
                ? query.Where(Expression.Lambda<Func<OrderEntity, bool>>(
                    Expression.NotEqual(member, Expression.Constant(null, typeof(TValue))), parameter))
                : query;

        var values = condition.Values.Select(ValueExpression<TValue>).ToArray();
        var present = nullable ? Expression.NotEqual(member, Expression.Constant(null, typeof(TValue))) : null;
        var matches = condition.Operator switch
        {
            FilterOperator.Equal => Expression.Equal(member, values[0]),
            FilterOperator.NotEqual => Expression.NotEqual(member, values[0]),
            FilterOperator.GreaterThan => Expression.GreaterThan(member, values[0]),
            FilterOperator.GreaterThanOrEqual => Expression.GreaterThanOrEqual(member, values[0]),
            FilterOperator.LessThan => Expression.LessThan(member, values[0]),
            FilterOperator.LessThanOrEqual => Expression.LessThanOrEqual(member, values[0]),
            FilterOperator.In => values.Skip(1).Aggregate<Expression, Expression>(Expression.Equal(member, values[0]),
                (current, value) => Expression.OrElse(current, Expression.Equal(member, value))),
            FilterOperator.Contains => Expression.Call(member, nameof(string.Contains), Type.EmptyTypes, values[0]),
            FilterOperator.StartsWith => Expression.Call(member, nameof(string.StartsWith), Type.EmptyTypes, values[0]),
            FilterOperator.EndsWith => Expression.Call(member, nameof(string.EndsWith), Type.EmptyTypes, values[0]),
            _ => throw new InvalidOperationException("The filter operator is not supported."),
        };
        var predicate = present is null ? matches : Expression.AndAlso(present, matches);
        return query.Where(Expression.Lambda<Func<OrderEntity, bool>>(predicate, parameter));
    }

    private static Expression ValueExpression<TValue>(object value)
    {
        var targetType = typeof(TValue);
        var underlyingType = Nullable.GetUnderlyingType(targetType) ?? targetType;
        var constant = Expression.Constant(value, underlyingType);
        return underlyingType == targetType ? constant : Expression.Convert(constant, targetType);
    }

    private static void RequireOperands(FilterCondition condition)
    {
        var valid = condition.Operator switch
        {
            FilterOperator.IsNull or FilterOperator.IsNotNull => condition.Values.Count == 0,
            FilterOperator.In => condition.Values.Count > 0,
            _ => condition.Values.Count == 1,
        };
        if (!valid) throw new InvalidOperationException("The filter has the wrong number of values.");
    }

    private static bool CanBeNull(Type type) => !type.IsValueType || Nullable.GetUnderlyingType(type) is not null;

    private static IQueryable<OrderEntity> ApplySort(
        IQueryable<OrderEntity> query,
        IReadOnlyList<SortOrder> sort)
    {
        IOrderedQueryable<OrderEntity>? ordered = null;
        foreach (var order in sort)
        {
            ordered = order.Field switch
            {

                "id" => ApplyOrder(query, ordered, order, value => value.Id),

                "total" => ApplyOrder(query, ordered, order, value => value.Total),

                "billingCustomerId" => ApplyOrder(query, ordered, order, value => value.BillingCustomerId),

                "shippingCustomerId" => ApplyOrder(query, ordered, order, value => value.ShippingCustomerId),

                "regionId" => ApplyOrder(query, ordered, order, value => value.RegionId),

                _ => throw new InvalidOperationException("Unknown field."),
            };
            query = ordered;
        }
        // The identifier decides last: without a total order, two pages could repeat or miss a record.
        return ordered is null
            ? query.OrderBy(value => value.Id)
            : ordered.ThenBy(value => value.Id);
    }

    private static IOrderedQueryable<OrderEntity> ApplyOrder<TValue>(
        IQueryable<OrderEntity> query,
        IOrderedQueryable<OrderEntity>? ordered,
        SortOrder order,
        Expression<Func<OrderEntity, TValue>> selector)
    {
        var nullsLast = NullsLast(selector);
        if (ordered is null)
        {
            var first = query.OrderBy(nullsLast);
            return order.Direction == SortDirection.Ascending ? first.ThenBy(selector) : first.ThenByDescending(selector);
        }
        var next = ordered.ThenBy(nullsLast);
        return order.Direction == SortDirection.Ascending ? next.ThenBy(selector) : next.ThenByDescending(selector);
    }

    private static Expression<Func<OrderEntity, bool>> NullsLast<TValue>(
        Expression<Func<OrderEntity, TValue>> selector)
    {
        if (!CanBeNull(typeof(TValue))) return _ => false;
        return Expression.Lambda<Func<OrderEntity, bool>>(
            Expression.Equal(selector.Body, Expression.Constant(null, typeof(TValue))), selector.Parameters);
    }
}
