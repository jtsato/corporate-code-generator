using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class GetOrderByIdProviderTests
{
    [Fact]
    public async Task ReturnsTheStoredEntity()
    {
        var repository = new OrderRepository();
        var provider = new GetOrderByIdProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var expected = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
        await repository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        }, cancellationToken);

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.Equal(expected, result);
    }

    [Fact]
    public async Task ReturnsNullForAnUnknownIdentifier()
    {
        var provider = new GetOrderByIdProvider(new OrderRepository());

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken);

        Assert.Null(result);
    }

    [Fact]
    public async Task ThrowsWhenCanceled()
    {
        var provider = new GetOrderByIdProvider(new OrderRepository());

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), new CancellationToken(canceled: true)));
    }
}
