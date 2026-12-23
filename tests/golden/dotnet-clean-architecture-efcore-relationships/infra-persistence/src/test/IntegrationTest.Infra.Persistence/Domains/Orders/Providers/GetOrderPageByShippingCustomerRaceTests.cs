using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Database;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

/// <summary>
/// Concurrent requests on Order and its Customer, on a real PostgreSQL: only row locks keep an
/// active Order from being left with a deleted Customer, and SQLite has none.
/// </summary>
public sealed class GetOrderPageByShippingCustomerRaceTests : IAsyncLifetime
{
    private const int Rounds = 25;
    private const int TimeoutInMilliseconds = 120_000;

    private readonly PostgreSqlTestDatabase database = new();

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() =>
        await database.InitializeAsync(services => EfCoreTestDatabase.AddParentsOfOrderAsync(Context(services)));

    public ValueTask DisposeAsync() => database.DisposeAsync();

    [Fact(Timeout = TimeoutInMilliseconds, Skip = PostgreSqlTestDatabase.SkipReason, SkipType = typeof(PostgreSqlTestDatabase), SkipUnless = nameof(PostgreSqlTestDatabase.IsConfigured))]
    public Task CreatesNoChildOfAParentDeletedMeanwhile() => RaceAgainstTheDeletionAsync(
        _ => Task.CompletedTask,
        services => ActivatorUtilities.CreateInstance<CreateOrderProvider>(services).ExecuteAsync(Child(), TestContext.Current.CancellationToken));

    [Fact(Timeout = TimeoutInMilliseconds, Skip = PostgreSqlTestDatabase.SkipReason, SkipType = typeof(PostgreSqlTestDatabase), SkipUnless = nameof(PostgreSqlTestDatabase.IsConfigured))]
    public Task RestoresNoChildOfAParentDeletedMeanwhile() => RaceAgainstTheDeletionAsync(
        async services =>
        {
            var children = services.GetRequiredService<OrderRepository>();
            await children.AddAsync(Stored(), Token);
            await children.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UnixEpoch, Token);
        },
        services => ActivatorUtilities.CreateInstance<RestoreOrderProvider>(services).ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken));

    [Fact(Timeout = TimeoutInMilliseconds, Skip = PostgreSqlTestDatabase.SkipReason, SkipType = typeof(PostgreSqlTestDatabase), SkipUnless = nameof(PostgreSqlTestDatabase.IsConfigured))]
    public async Task WritesAChildAndItsParentAtOnceWithoutADeadlock()
    {
        for (var round = 0; round < Rounds; round++)
        {
            await PrepareAsync(_ => Task.CompletedTask);

            // Both requests lock the parent and a record both point to, so they must lock them in the same order.
            var (written, updated) = await database.RaceAsync(
                services => ActivatorUtilities.CreateInstance<CreateOrderProvider>(services).ExecuteAsync(Child(), TestContext.Current.CancellationToken),
                services => ActivatorUtilities.CreateInstance<UpdateCustomerProvider>(services).ExecuteAsync(Parent(), TestContext.Current.CancellationToken));

            Assert.True(written && updated, $"Round {round}: created {written}, updated {updated}.");
        }
    }

    private static ApplicationDbContext Context(IServiceProvider services) => services.GetRequiredService<ApplicationDbContext>();

    private async Task RaceAgainstTheDeletionAsync(Func<IServiceProvider, Task> prepare, Func<IServiceProvider, Task> write)
    {
        for (var round = 0; round < Rounds; round++)
        {
            await PrepareAsync(prepare);

            var (written, deleted) = await database.RaceAsync(
                write,
                services => ActivatorUtilities.CreateInstance<DeleteCustomerProvider>(services).ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token));
            var (childIsActive, parentIsActive) = await database.RequestAsync(async services => (
                await services.GetRequiredService<OrderRepository>().FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token) is not null,
                await services.GetRequiredService<CustomerRepository>().FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token) is not null));

            Assert.True(written != deleted, $"Round {round}: written {written}, deleted {deleted}.");
            Assert.Equal((written, !deleted), (childIsActive, parentIsActive));
        }
    }

    /// <summary>Leaves the parent active and without children, except what the race itself needs.</summary>
    private Task<bool> PrepareAsync(Func<IServiceProvider, Task> prepare) => database.RequestAsync(async services =>
    {
        var context = Context(services);
        await context.Set<OrderEntity>().ExecuteDeleteAsync(Token);
        await context.Set<CustomerEntity>().Where(value => value.Id == new Guid("00000000-0000-4000-8000-000000000003")).ExecuteDeleteAsync(Token);
        await services.GetRequiredService<CustomerRepository>().AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000003"),
            Name = "sample-3",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, Token);
        await prepare(services);

        return true;
    });

    private static Customer Parent() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000003"),
        Name = "sample-3",
        RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
    };

    private static OrderEntity Stored() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Total = 1.5m,
        BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000003"),
        RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
    };

    private static Order Child() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Total = 1.5m,
        BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000003"),
        RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
    };
}
