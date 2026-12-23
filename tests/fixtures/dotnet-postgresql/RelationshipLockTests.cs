using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Database;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

/// <summary>
/// The row locks of the relationship rules on a real PostgreSQL, in interleavings that do not
/// depend on luck: another transaction holds a row until the server reports that both requests
/// wait for it, and PostgreSQL then serves them in the order they came. The smoke
/// `dotnet-postgresql.smoke.test.ts` copies this file into a generated application.
/// </summary>
public sealed class RelationshipLockTests : IAsyncLifetime
{
    private const int Timeout = 120_000;

    private static readonly Guid RegionId = new("00000000-0000-4000-8000-000000000001");
    private static readonly Guid ParentId = new("00000000-0000-4000-8000-000000000002");
    private static readonly Guid OtherCustomerId = new("00000000-0000-4000-8000-000000000003");
    private static readonly Guid OrderId = new("00000000-0000-4000-8000-000000000004");
    private static readonly Guid OtherOrderId = new("00000000-0000-4000-8000-000000000005");

    private readonly PostgreSqlTestDatabase database = new();

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() =>
        await database.InitializeAsync(async services =>
        {
            await services.GetRequiredService<RegionRepository>().AddAsync(new RegionEntity { Id = RegionId, Name = "region" }, Token);
            foreach (var id in new[] { ParentId, OtherCustomerId })
                await services.GetRequiredService<CustomerRepository>().AddAsync(new CustomerEntity
                {
                    Id = id,
                    Name = "customer",
                    RegionId = RegionId,
                    CreatedAt = DateTimeOffset.UtcNow,
                    UpdatedAt = DateTimeOffset.UtcNow,
                }, Token);
        });

    public ValueTask DisposeAsync() => database.DisposeAsync();

    [Theory(Timeout = Timeout)]
    [InlineData("create", true)]
    [InlineData("create", false)]
    [InlineData("move", true)]
    [InlineData("move", false)]
    [InlineData("restore", true)]
    [InlineData("restore", false)]
    public async Task KeepsNoActiveChildOfADeletedParent(string operation, bool childFirst)
    {
        var child = await PrepareAsync(operation);
        Func<IServiceProvider, Task> deletion = services => ActivatorUtilities.CreateInstance<DeleteCustomerProvider>(services).ExecuteAsync(ParentId, Token);

        var results = childFirst
            ? await QueueAsync(child, deletion, TestContext.Current.CancellationToken)
            : await QueueAsync(deletion, child, TestContext.Current.CancellationToken);

        var orphans = await database.RequestAsync(services => (
            from order in services.GetRequiredService<ApplicationDbContext>().Set<OrderEntity>()
            join customer in services.GetRequiredService<ApplicationDbContext>().Set<CustomerEntity>() on order.BillingCustomerId equals customer.Id
            where order.DeletedAt == null && customer.DeletedAt != null
            select order).CountAsync(Token));
        Assert.True(orphans == 0, $"orphans: {orphans} active order of a deleted customer");
        Assert.True(results.Waited, "a request did not wait for the row of the parent");
        // The first request in the queue wins, and the other one sees what it did.
        Assert.Equal((true, false), (results.First, results.Second));
    }

    [Fact(Timeout = Timeout)]
    public async Task LocksTwoParentsOfOneTypeInOneOrder()
    {
        await AddOrderAsync(OrderId, OtherCustomerId);
        await AddOrderAsync(OtherOrderId, OtherCustomerId);

        // The same two customers, named in opposite order.
        var results = await QueueAsync(
            services => UpdateAsync(services, OrderId, ParentId, OtherCustomerId),
            services => UpdateAsync(services, OtherOrderId, OtherCustomerId, ParentId),
            TestContext.Current.CancellationToken);

        Assert.Equal((true, true, true), results);
    }

    [Fact(Timeout = Timeout)]
    public async Task LocksParentsOfDifferentTypesInOneOrder()
    {
        await AddOrderAsync(OrderId, ParentId);

        // Both need the customer and the region: one as its own row and its parent, the other as two parents.
        var results = await QueueAsync(
            services => ActivatorUtilities.CreateInstance<UpdateCustomerProvider>(services)
                .ExecuteAsync(new Customer { Id = ParentId, Name = "renamed", RegionId = RegionId, UpdatedAt = DateTimeOffset.UtcNow }, Token),
            services => UpdateAsync(services, OrderId, ParentId, null),
            TestContext.Current.CancellationToken);

        Assert.Equal((true, true, true), results);
    }

    private async Task<Func<IServiceProvider, Task>> PrepareAsync(string operation)
    {
        switch (operation)
        {
            case "create":
                return services => ActivatorUtilities.CreateInstance<CreateOrderProvider>(services)
                    .ExecuteAsync(new Order { Id = OrderId, Total = 1m, BillingCustomerId = ParentId }, Token);
            case "move":
                await AddOrderAsync(OrderId, OtherCustomerId);

                return services => UpdateAsync(services, OrderId, ParentId, null);
            default:
                await AddOrderAsync(OrderId, ParentId);
                await database.RequestAsync(services => services.GetRequiredService<OrderRepository>().SoftDeleteAsync(OrderId, DateTimeOffset.UtcNow, Token));

                return services => ActivatorUtilities.CreateInstance<RestoreOrderProvider>(services).ExecuteAsync(OrderId, Token);
        }
    }

    private Task AddOrderAsync(Guid id, Guid customer) => database.RequestAsync(services =>
        services.GetRequiredService<OrderRepository>().AddAsync(new OrderEntity { Id = id, Total = 1m, BillingCustomerId = customer }, Token));

    private static Task UpdateAsync(IServiceProvider services, Guid id, Guid billing, Guid? shipping) =>
        ActivatorUtilities.CreateInstance<UpdateOrderProvider>(services).ExecuteAsync(
            new Order { Id = id, Total = 2m, BillingCustomerId = billing, ShippingCustomerId = shipping, RegionId = RegionId }, Token);

    /// <summary>
    /// Holds the row of the parent, starts the first request, waits until it is blocked, does the same with
    /// the second and lets both go. Tells whether each succeeded, and whether both really waited.
    /// </summary>
    private Task<(bool First, bool Second, bool Waited)> QueueAsync(
        Func<IServiceProvider, Task> first, Func<IServiceProvider, Task> second, CancellationToken cancellationToken) =>
        database.RequestAsync(async services =>
        {
            var context = services.GetRequiredService<ApplicationDbContext>();
            await using var holder = await context.Database.BeginTransactionAsync(cancellationToken);
            await context.Database.ExecuteSqlAsync($"""SELECT 1 FROM customers WHERE "Id" = {ParentId} FOR UPDATE""", cancellationToken);

            var firstRequest = SucceedsAsync(first);
            var firstWaited = await WaitsAsync(firstRequest, 1, cancellationToken);
            var secondRequest = SucceedsAsync(second);
            var secondWaited = await WaitsAsync(secondRequest, firstWaited ? 2 : 1, cancellationToken);
            await holder.CommitAsync(cancellationToken);

            return (await firstRequest, await secondRequest, firstWaited && secondWaited);
        });

    /// <summary>True once the server reports that many blocked requests, false when the request ends instead.</summary>
    private async Task<bool> WaitsAsync(Task request, int blockedRequests, CancellationToken cancellationToken)
    {
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(TimeSpan.FromSeconds(15));
        while (!request.IsCompleted)
        {
            // On a connection of its own: a transaction sees the activity of its first look at it.
            var blocked = await database.RequestAsync(services => services.GetRequiredService<ApplicationDbContext>().Database.SqlQuery<int>(
                $"""
                SELECT count(*)::int AS "Value" FROM pg_stat_activity
                WHERE datname = current_database() AND wait_event_type = 'Lock'
                """).SingleAsync(deadline.Token));
            if (blocked >= blockedRequests) return true;

            await Task.Delay(20, deadline.Token);
        }

        return false;
    }

    /// <summary>False when a rule refuses the request. Any other failure, such as a deadlock, ends the test.</summary>
    private async Task<bool> SucceedsAsync(Func<IServiceProvider, Task> request)
    {
        try
        {
            return await database.RequestAsync(async services =>
            {
                await request(services);

                return true;
            });
        }
        catch (Exception exception) when (exception is NotFoundException or ConflictException)
        {
            return false;
        }
    }
}
