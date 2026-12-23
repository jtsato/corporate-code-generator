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

public sealed class RestoreOrderProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();
    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfOrderAsync();
    public async ValueTask DisposeAsync() => await database.DisposeAsync();
    private OrderRepository Repository() => database.Services.GetRequiredService<OrderRepository>();
    [Fact]
    public async Task RestoresADeletedEntity()
    {
        var repository = Repository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);

        var result = await new RestoreOrderProvider(repository, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>()).ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.True(result);
        Assert.NotNull(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
        Assert.Null(await repository.FindDeletedByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    private static OrderEntity Stored() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Total = 1.5m,
        BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
    };
}
