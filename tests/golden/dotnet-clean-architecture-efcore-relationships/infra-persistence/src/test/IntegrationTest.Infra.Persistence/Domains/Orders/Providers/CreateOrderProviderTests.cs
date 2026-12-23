using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class CreateOrderProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfOrderAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private OrderRepository Repository() => database.Services.GetRequiredService<OrderRepository>();
    [Fact]
    public async Task StoresTheEntityThroughTheRepository()
    {
        var repository = Repository();
        var provider = new CreateOrderProvider(repository, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
        var expected = new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var result = await provider.ExecuteAsync(model, cancellationToken);

        Assert.Equal(model, result);
        Assert.Equal(expected, await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task RejectsAnIdentifierAlreadyStored()
    {
        var repository = Repository();
        var provider = new CreateOrderProvider(repository, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
        await provider.ExecuteAsync(model, cancellationToken);

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(model, cancellationToken));

        Assert.Equal("order.already-exists", exception.MessageKey);
        Assert.Equal("Order already exists.", exception.Message);
        Assert.Equal(["id"], exception.Violations.Select(violation => violation.Field));
        Assert.All(exception.Violations, violation => Assert.Equal("common.conflict.value.duplicate", violation.MessageKey));
    }

    [Fact]
    public async Task ReportsAValueStoredAfterTheCheckAsAConflict()
    {
        var provider = new CreateOrderProvider(Repository(), database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        database.FailInsertsWith("23505");

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(Sample(), TestContext.Current.CancellationToken));

        Assert.Equal("order.already-exists", exception.MessageKey);
    }

    [Fact]
    public async Task DoesNotReportAnotherDatabaseFailureAsAConflict()
    {
        var provider = new CreateOrderProvider(Repository(), database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        database.FailInsertsWith("42703");

        await Assert.ThrowsAsync<global::Microsoft.EntityFrameworkCore.DbUpdateException>(
            () => provider.ExecuteAsync(Sample(), TestContext.Current.CancellationToken));
    }

    private static Order Sample() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Total = 1.5m,
        BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
    };

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = Repository();
        var provider = new CreateOrderProvider(repository, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var model = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(model, new CancellationToken(canceled: true)));

        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken));
    }
}
