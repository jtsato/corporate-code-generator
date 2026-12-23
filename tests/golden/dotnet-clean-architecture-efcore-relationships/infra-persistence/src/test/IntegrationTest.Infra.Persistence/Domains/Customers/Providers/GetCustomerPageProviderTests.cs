using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class GetCustomerPageProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfCustomerAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private CustomerRepository Repository() => database.Services.GetRequiredService<CustomerRepository>();
    [Fact]
    public async Task ReturnsThePageInTheOrderOfTheIdentifiers()
    {
        var provider = await ProviderWithBothSamplesAsync();

        var result = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, TestContext.Current.CancellationToken);

        Assert.Equal([First(), Second()], result.Items);
        Assert.Equal(0, result.Page);
        Assert.Equal(20, result.Size);
        Assert.Equal(2L, result.TotalItems);
    }

    [Fact]
    public async Task SlicesThePageByItsIndexAndSize()
    {
        var provider = await ProviderWithBothSamplesAsync();

        var result = await provider.ExecuteAsync(new PageRequest(1, 1), FilterExpression.Empty, TestContext.Current.CancellationToken);

        Assert.Equal([Second()], result.Items);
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
    public async Task OrdersEqualValuesByTheIdentifierInBothDirections()
    {
        var repository = Repository();
        var cancellationToken = TestContext.Current.CancellationToken;

        // The tied entity goes in first: equal sort values follow the identifier, descending included.
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);
        var provider = new GetCustomerPageProvider(repository);

        var ascending = await provider.ExecuteAsync(new PageRequest(0, 20, [new SortOrder("name", SortDirection.Ascending)]), FilterExpression.Empty, cancellationToken);
        var descending = await provider.ExecuteAsync(new PageRequest(0, 20, [new SortOrder("name", SortDirection.Descending)]), FilterExpression.Empty, cancellationToken);

        Assert.Equal([First().Id, Second().Id], ascending.Items.Select(item => item.Id));
        Assert.Equal([First().Id, Second().Id], descending.Items.Select(item => item.Id));
        Assert.Equal([descending.Items[0]], (await provider.ExecuteAsync(new PageRequest(0, 1, [new SortOrder("name", SortDirection.Descending)]), FilterExpression.Empty, cancellationToken)).Items);
        Assert.Equal([descending.Items[1]], (await provider.ExecuteAsync(new PageRequest(1, 1, [new SortOrder("name", SortDirection.Descending)]), FilterExpression.Empty, cancellationToken)).Items);
    }

    [Fact]
    public async Task KeepsTheOrderWhateverTheDatabaseReadsFirst()
    {
        var provider = await ProviderWithBothSamplesAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        var before = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        // SQLite then returns the rows of a query without an order the other way round.
        await database.ReverseUnorderedReadsAsync(cancellationToken);
        var after = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        Assert.Equal(before.Items, after.Items);
    }

    [Fact]
    public async Task ReturnsAnEmptyPageWhoseOffsetExceedsAnInt32()
    {
        var provider = await ProviderWithBothSamplesAsync();

        // The offset is 2^32, which a cast to an Int32 would turn into the first page.
        var result = await provider.ExecuteAsync(new PageRequest(67108864, 64), FilterExpression.Empty, TestContext.Current.CancellationToken);

        Assert.Empty(result.Items);
        Assert.Equal(2L, result.TotalItems);
    }

    [Fact]
    public async Task ThrowsWhenCanceled()
    {
        var provider = new GetCustomerPageProvider(Repository());

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, new CancellationToken(canceled: true)));
    }

    private async Task<GetCustomerPageProvider> ProviderWithBothSamplesAsync()
    {
        var repository = Repository();
        var cancellationToken = TestContext.Current.CancellationToken;

        // The second sample goes in first: the page follows the order of the identifiers, not insertion order.
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);

        return new GetCustomerPageProvider(repository);
    }

    private static Customer First()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }

    private static Customer Second()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }
}
