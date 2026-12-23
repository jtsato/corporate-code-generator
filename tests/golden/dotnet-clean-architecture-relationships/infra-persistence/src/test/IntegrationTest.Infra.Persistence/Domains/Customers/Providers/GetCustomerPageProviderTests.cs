using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class GetCustomerPageProviderTests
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
        var repository = new CustomerRepository();
        var cancellationToken = TestContext.Current.CancellationToken;

        // The tied entity goes in first: equal sort values keep the insertion order, descending included.
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample",
            Email = "sample-2",
        }, cancellationToken);
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        }, cancellationToken);
        var provider = new GetCustomerPageProvider(repository);

        var ascending = await provider.ExecuteAsync(new PageRequest(0, 20, [new SortOrder("name", SortDirection.Ascending)]), FilterExpression.Empty, cancellationToken);
        var descending = await provider.ExecuteAsync(new PageRequest(0, 20, [new SortOrder("name", SortDirection.Descending)]), FilterExpression.Empty, cancellationToken);

        Assert.Equal([Second().Id, First().Id], ascending.Items.Select(item => item.Id));
        Assert.Equal([Second().Id, First().Id], descending.Items.Select(item => item.Id));
    }

    [Fact]
    public async Task ThrowsWhenCanceled()
    {
        var provider = new GetCustomerPageProvider(new CustomerRepository());

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, new CancellationToken(canceled: true)));
    }

    private static async Task<GetCustomerPageProvider> ProviderWithBothSamplesAsync()
    {
        var repository = new CustomerRepository();
        var cancellationToken = TestContext.Current.CancellationToken;

        // The second sample goes in first: the page follows insertion order, not the order of the identifiers.
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            Email = "sample-2",
        }, cancellationToken);
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        }, cancellationToken);

        return new GetCustomerPageProvider(repository);
    }

    private static Customer First()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };
    }

    private static Customer Second()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            Email = "sample-2",
        };
    }
}
