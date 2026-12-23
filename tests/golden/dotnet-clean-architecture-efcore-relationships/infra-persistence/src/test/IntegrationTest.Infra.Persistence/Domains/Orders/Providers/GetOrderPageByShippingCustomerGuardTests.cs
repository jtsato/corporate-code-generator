using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Time;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

/// <summary>
/// The rules between Order and its Customer, one request at a time: SQLite has no row locks,
/// so these tests cannot show two requests that wait for each other.
/// </summary>
public sealed class GetOrderPageByShippingCustomerGuardTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    private OrderRepository Children => database.Services.GetRequiredService<OrderRepository>();

    private CustomerRepository Parents => database.Services.GetRequiredService<CustomerRepository>();

    private CreateOrderProvider Create => new(Children, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());

    private UpdateOrderProvider Update => new(Children, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());

    private RestoreOrderProvider Restore => new(Children, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());

    private DeleteCustomerProvider DeleteParent => new(Parents, new FixedClock(), database.Services.GetRequiredService<OrderRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());

    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfOrderAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    [Fact]
    public async Task RejectsAWriteWhoseParentIsUnknown()
    {
        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => Create.ExecuteAsync(Child(), Token)));
        await Children.AddAsync(ChildOfAnotherParent(), Token);
        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => Update.ExecuteAsync(Child(), Token)));
    }

    [Fact]
    public async Task RejectsAWriteWhoseParentIsDeleted()
    {
        await StoreParentAsync();
        Assert.True(await DeleteParent.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token));

        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => Create.ExecuteAsync(Child(), Token)));
        await Children.AddAsync(ChildOfAnotherParent(), Token);
        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => Update.ExecuteAsync(Child(), Token)));
    }

    [Fact]
    public async Task RejectsARestoreWhoseParentIsDeleted()
    {
        await StoreParentAsync();
        await Create.ExecuteAsync(Child(), Token);
        Assert.True(await Children.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UnixEpoch, Token));
        Assert.True(await DeleteParent.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token));

        AssertDeletedParent(await Assert.ThrowsAsync<ConflictException>(() => Restore.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token)));
        Assert.Null(await Children.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token));
    }

    [Fact]
    public async Task KeepsAParentUntilItsLastActiveChildIsDeleted()
    {
        await StoreParentAsync();
        await Create.ExecuteAsync(Child(), Token);

        AssertActiveChildren(await Assert.ThrowsAsync<ConflictException>(() => DeleteParent.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token)));
        Assert.True(await Children.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UnixEpoch, Token));

        Assert.True(await DeleteParent.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token));
    }

    [Fact]
    public async Task MovesAChildThatAnotherRequestMovedMeanwhile()
    {
        await StoreParentAsync();
        await Children.AddAsync(Stored(), Token);
        var elsewhere = ChildOfAnotherParent().ShippingCustomerId;
        await database.Context.Set<OrderEntity>().ExecuteUpdateAsync(
            setters => setters.SetProperty(value => value.ShippingCustomerId, elsewhere), Token);

        await Update.ExecuteAsync(Child(), Token);

        Assert.Equal(Child().ShippingCustomerId, (await Children.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token))?.ShippingCustomerId);
    }

    [Fact]
    public async Task HasAForeignKeyBehindTheChecks()
    {
        await Assert.ThrowsAsync<DbUpdateException>(() => Children.AddAsync(Stored(), Token));
    }

    private Task StoreParentAsync() => Parents.AddAsync(new CustomerEntity
    {
        Id = new Guid("00000000-0000-4000-8000-000000000003"),
        Name = "sample-3",
        RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
    }, Token);

    private static OrderEntity Stored() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Total = 1.5m,
        BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000003"),
        RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
    };

    private static OrderEntity ChildOfAnotherParent() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Total = 1.5m,
        BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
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

    private static void AssertMissingParent(NotFoundException exception)
    {
        Assert.Equal("customer.not-found", exception.MessageKey);
        Assert.Equal("Customer was not found.", exception.Message);
    }

    private static void AssertDeletedParent(ConflictException exception)
    {
        Assert.Equal("order.shipping-customer-deleted", exception.MessageKey);
        Assert.Equal("Order cannot be restored because its shipping customer is deleted.", exception.Message);
        Assert.Empty(exception.Violations);
    }

    private static void AssertActiveChildren(ConflictException exception)
    {
        Assert.Equal("customer.has-orders", exception.MessageKey);
        Assert.Equal("Customer has active orders.", exception.Message);
        Assert.Empty(exception.Violations);
    }

    private sealed class FixedClock : IClock
    {
        public DateTimeOffset GetUtcNow() => new(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);
    }
}
