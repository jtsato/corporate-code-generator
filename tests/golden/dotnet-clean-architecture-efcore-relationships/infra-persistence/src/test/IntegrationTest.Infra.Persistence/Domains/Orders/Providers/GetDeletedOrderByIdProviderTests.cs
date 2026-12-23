using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class GetDeletedOrderByIdProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();
    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfOrderAsync();
    public async ValueTask DisposeAsync() => await database.DisposeAsync();
    private OrderRepository Repository() => database.Services.GetRequiredService<OrderRepository>();
    [Fact]
    public async Task ReturnsTheDeletedTombstone()
    {
        var repository = Repository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        }, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);

        var result = await new GetDeletedOrderByIdProvider(repository).ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.NotNull(result);
        Assert.Equal(new Guid("00000000-0000-4000-8000-000000000001"), result.Id);
        Assert.NotEqual(default, result.DeletedAt);
    }
}
