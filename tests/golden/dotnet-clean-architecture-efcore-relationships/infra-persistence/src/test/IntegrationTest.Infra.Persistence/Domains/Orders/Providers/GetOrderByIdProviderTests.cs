using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class GetOrderByIdProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfOrderAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private OrderRepository Repository() => database.Services.GetRequiredService<OrderRepository>();
    [Fact]
    public async Task ReturnsTheStoredEntity()
    {
        var repository = Repository();
        var provider = new GetOrderByIdProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var expected = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
        await repository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        }, cancellationToken);

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.Equal(expected, result);
    }

    [Fact]
    public async Task ReturnsNullForAnUnknownIdentifier()
    {
        var provider = new GetOrderByIdProvider(Repository());

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken);

        Assert.Null(result);
    }

    [Fact]
    public async Task ThrowsWhenCanceled()
    {
        var provider = new GetOrderByIdProvider(Repository());

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), new CancellationToken(canceled: true)));
    }
}
