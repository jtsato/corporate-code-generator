using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class DeleteOrderProviderTests
{
    [Fact]
    public async Task RemovesTheStoredEntity()
    {
        var repository = new OrderRepository();
        var provider = new DeleteOrderProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.True(result);
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
        Assert.NotNull(await repository.FindDeletedByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task ReturnsFalseForAnUnknownIdentifier()
    {
        var provider = new DeleteOrderProvider(new OrderRepository());

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken);

        Assert.False(result);
    }

    [Fact]
    public async Task KeepsTheDeletedIdentifierReserved()
    {
        var repository = new OrderRepository();
        var provider = new DeleteOrderProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);
        await Assert.ThrowsAsync<global::Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions.ConflictException>(
            () => repository.AddAsync(Stored(), cancellationToken));

        var page = await new GetOrderPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([OtherModel()], page.Items);
    }

    [Fact]
    public async Task RemovesNothingWhenCanceled()
    {
        var repository = new OrderRepository();
        var provider = new DeleteOrderProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), new CancellationToken(canceled: true)));

        Assert.Equal(Stored(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    private static OrderEntity Stored()
    {
        return new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
    }

    private static OrderEntity Other()
    {
        return new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        };
    }

    private static Order StoredModel()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
    }

    private static Order OtherModel()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        };
    }
}
