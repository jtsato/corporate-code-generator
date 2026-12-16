using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Domains.Wallets.Providers;

public sealed class GetWalletPageProviderTests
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

        Assert.Equal("Unknown filter field.", exception.Message);
    }

    [Fact]
    public async Task ThrowsWhenCanceled()
    {
        var provider = new GetWalletPageProvider(new WalletRepository());

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, new CancellationToken(canceled: true)));
    }

    private static async Task<GetWalletPageProvider> ProviderWithBothSamplesAsync()
    {
        var repository = new WalletRepository();
        var cancellationToken = TestContext.Current.CancellationToken;

        // The second sample goes in first: the page follows insertion order, not the order of the identifiers.
        await repository.AddAsync(new WalletEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Balance = 2.5m,
        }, cancellationToken);
        await repository.AddAsync(new WalletEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
        }, cancellationToken);

        return new GetWalletPageProvider(repository);
    }

    private static Wallet First()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
        };
    }

    private static Wallet Second()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Balance = 2.5m,
        };
    }
}
