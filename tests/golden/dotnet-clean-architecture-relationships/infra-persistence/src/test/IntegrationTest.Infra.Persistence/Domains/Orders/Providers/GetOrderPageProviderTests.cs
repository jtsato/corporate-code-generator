using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class GetOrderPageProviderTests
{
    [Fact]
    public async Task ReturnsThePageInInsertionOrder()
    {
        var provider = await ProviderWithBothSamplesAsync();

        var result = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, TestContext.Current.CancellationToken);

        Assert.Equal([Second(), First()], result.Items);
        Assert.Equal(0, result.Page);
        Assert.Equal(20, result.Size);
        Assert.Equal(2L, result.TotalItems);
    }

    [Fact]
    public async Task SlicesThePageByItsIndexAndSize()
    {
        var provider = await ProviderWithBothSamplesAsync();

        var result = await provider.ExecuteAsync(new PageRequest(1, 1), FilterExpression.Empty, TestContext.Current.CancellationToken);

        Assert.Equal([First()], result.Items);
        Assert.Equal(2L, result.TotalItems);
        Assert.Equal(2L, result.TotalPages);
    }

    [Fact]
    public async Task ReturnsAnEmptyPageWithTheTotalsPastTheEnd()
    {
        var provider = await ProviderWithBothSamplesAsync();

        var result = await provider.ExecuteAsync(new PageRequest(5, 1), FilterExpression.Empty, TestContext.Current.CancellationToken);

        Assert.Empty(result.Items);
        Assert.Equal(2L, result.TotalItems);
    }

    [Fact]
    public async Task FiltersBeforeSlicing()
    {
        var provider = await ProviderWithBothSamplesAsync();
        var filter = new FilterExpression([new FilterCondition("id", FilterOperator.Equal, [new Guid("00000000-0000-4000-8000-000000000001")])]);

        var result = await provider.ExecuteAsync(new PageRequest(0, 1), filter, TestContext.Current.CancellationToken);

        Assert.Equal([First()], result.Items);
        Assert.Equal(1L, result.TotalItems);
    }

    [Fact]
    public async Task CombinesTheConditionsWithAnd()
    {
        var provider = await ProviderWithBothSamplesAsync();
        var filter = new FilterExpression([
            new FilterCondition("id", FilterOperator.In, [new Guid("00000000-0000-4000-8000-000000000001"), new Guid("00000000-0000-4000-8000-000000000002")]),
            new FilterCondition("id", FilterOperator.NotEqual, [new Guid("00000000-0000-4000-8000-000000000001")]),
        ]);

        var result = await provider.ExecuteAsync(new PageRequest(0, 20), filter, TestContext.Current.CancellationToken);

        Assert.Equal([Second()], result.Items);
        Assert.Equal(1L, result.TotalItems);
    }

    [Fact]
    public async Task RejectsAFilterOnAFieldTheEntityDoesNotHave()
    {
        var provider = await ProviderWithBothSamplesAsync();
        var filter = new FilterExpression([new FilterCondition("rejected-field", FilterOperator.IsNull, [])]);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(
            () => provider.ExecuteAsync(new PageRequest(0, 20), filter, TestContext.Current.CancellationToken));

        Assert.Equal("Unknown field.", exception.Message);
    }

    [Fact]
    public async Task SortsBeforeSlicingWithoutChangingTheTotals()
    {
        var provider = await ProviderWithBothSamplesAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        var ascending = new SortOrder("id", SortDirection.Ascending);
        var descending = new SortOrder("id", SortDirection.Descending);

        var all = await provider.ExecuteAsync(new PageRequest(0, 20, [ascending]), FilterExpression.Empty, cancellationToken);
        var reversed = await provider.ExecuteAsync(new PageRequest(0, 20, [descending]), FilterExpression.Empty, cancellationToken);
        var firstDescending = await provider.ExecuteAsync(new PageRequest(0, 1, [descending]), FilterExpression.Empty, cancellationToken);
        var secondDescending = await provider.ExecuteAsync(new PageRequest(1, 1, [descending]), FilterExpression.Empty, cancellationToken);

        Assert.Equal([First(), Second()], all.Items);
        Assert.Equal([Second(), First()], reversed.Items);
        Assert.Equal([Second()], firstDescending.Items);
        Assert.Equal([First()], secondDescending.Items);
        Assert.Equal(2L, firstDescending.TotalItems);
        Assert.Equal(2L, secondDescending.TotalPages);
    }

    [Fact]
    public async Task SortsAfterFiltering()
    {
        var provider = await ProviderWithBothSamplesAsync();
        var filter = new FilterExpression([new FilterCondition("id", FilterOperator.Equal, [new Guid("00000000-0000-4000-8000-000000000001")])]);

        var result = await provider.ExecuteAsync(new PageRequest(0, 20, [new SortOrder("id", SortDirection.Descending)]), filter, TestContext.Current.CancellationToken);

        Assert.Equal([First()], result.Items);
        Assert.Equal(1L, result.TotalItems);
    }

    [Fact]
    public async Task RejectsASortOnAFieldTheEntityDoesNotHave()
    {
        var provider = await ProviderWithBothSamplesAsync();
        var sort = new PageRequest(0, 20, [new SortOrder("rejected-field", SortDirection.Ascending)]);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(
            () => provider.ExecuteAsync(sort, FilterExpression.Empty, TestContext.Current.CancellationToken));

        Assert.Equal("Unknown field.", exception.Message);
    }

    [Fact]
    public async Task KeepsTheInsertionOrderOfEqualValuesInBothDirections()
    {
        var repository = new OrderRepository();
        var cancellationToken = TestContext.Current.CancellationToken;

        // The tied entity goes in first: equal sort values keep the insertion order, descending included.
        await repository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Total = 1.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        }, cancellationToken);
        await repository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        }, cancellationToken);
        var provider = new GetOrderPageProvider(repository);

        var ascending = await provider.ExecuteAsync(new PageRequest(0, 20, [new SortOrder("total", SortDirection.Ascending)]), FilterExpression.Empty, cancellationToken);
        var descending = await provider.ExecuteAsync(new PageRequest(0, 20, [new SortOrder("total", SortDirection.Descending)]), FilterExpression.Empty, cancellationToken);

        Assert.Equal([Second().Id, First().Id], ascending.Items.Select(item => item.Id));
        Assert.Equal([Second().Id, First().Id], descending.Items.Select(item => item.Id));
    }

    [Fact]
    public async Task ThrowsWhenCanceled()
    {
        var provider = new GetOrderPageProvider(new OrderRepository());

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, new CancellationToken(canceled: true)));
    }

    private static async Task<GetOrderPageProvider> ProviderWithBothSamplesAsync()
    {
        var repository = new OrderRepository();
        var cancellationToken = TestContext.Current.CancellationToken;

        // The second sample goes in first: the page follows insertion order, not the order of the identifiers.
        await repository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        }, cancellationToken);
        await repository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        }, cancellationToken);

        return new GetOrderPageProvider(repository);
    }

    private static Order First()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
    }

    private static Order Second()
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
