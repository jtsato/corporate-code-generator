using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class GetDeletedOrderPageProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();
    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfOrderAsync();
    public async ValueTask DisposeAsync() => await database.DisposeAsync();
    private OrderRepository Repository() => database.Services.GetRequiredService<OrderRepository>();
    [Fact]
    public async Task PagesDeletedTombstonesOnly()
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

        var result = await new GetDeletedOrderPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        Assert.Single(result.Items);
        Assert.Equal(new Guid("00000000-0000-4000-8000-000000000001"), result.Items[0].Id);
    }

    [Fact]
    public async Task KeepsTheOrderWhateverTheDatabaseReadsFirst()
    {
        var repository = Repository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Total = 2.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
        }, cancellationToken);
        await repository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        }, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000002"), DateTimeOffset.UtcNow, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);
        var provider = new GetDeletedOrderPageProvider(repository);
        var before = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        // SQLite then returns the rows of a query without an order the other way round.
        await database.ReverseUnorderedReadsAsync(cancellationToken);
        var after = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        Assert.Equal(2, before.Items.Count);
        Assert.Equal(before.Items, after.Items);
        Assert.Empty((await provider.ExecuteAsync(new PageRequest(67108864, 64), FilterExpression.Empty, cancellationToken)).Items);
    }
}
