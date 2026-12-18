using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.UnitTest.Core.Domains.Wallets.UseCases;

public sealed class GetWalletPageUseCaseTests
{
    [Fact]
    public async Task ReturnsThePageTheGatewayProducedForTheRequestedPageAndFilter()
    {
        var entity = new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
        };
        var expected = new PageResult<Wallet>([entity], 2, 5, 11);
        var gateway = new FakeGetWalletPageGateway(expected);
        var useCase = new GetWalletPageUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var filter = new FilterExpression([new FilterCondition("id", FilterOperator.Equal, [new Guid("00000000-0000-4000-8000-000000000001")])]);
        var query = new GetWalletPageQuery { Page = 2, Size = 5, Filter = filter };

        var result = await useCase.ExecuteAsync(query, cancellationToken);

        Assert.Same(expected, result);
        var received = Assert.Single(gateway.ReceivedPages);
        Assert.Equal(2, received.Page);
        Assert.Equal(5, received.Size);
        Assert.Same(filter, Assert.Single(gateway.ReceivedFilters));
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task AppliesTheDefaultPageAndSizeAndAnEmptyFilter()
    {
        var gateway = new FakeGetWalletPageGateway(new PageResult<Wallet>([], 0, 20, 0));
        var useCase = new GetWalletPageUseCase(gateway);

        await useCase.ExecuteAsync(new GetWalletPageQuery(), TestContext.Current.CancellationToken);

        var received = Assert.Single(gateway.ReceivedPages);
        Assert.Equal(PageRequest.DefaultPage, received.Page);
        Assert.Equal(PageRequest.DefaultSize, received.Size);
        Assert.Empty(received.Sort);
        Assert.Same(FilterExpression.Empty, Assert.Single(gateway.ReceivedFilters));
    }

    [Fact]
    public async Task PassesTheSortToTheGatewayInOrder()
    {
        var gateway = new FakeGetWalletPageGateway(new PageResult<Wallet>([], 0, 20, 0));
        var useCase = new GetWalletPageUseCase(gateway);
        var query = new GetWalletPageQuery
        {
            Sort = [new SortOrder("id", SortDirection.Descending), new SortOrder("id", SortDirection.Ascending)],
        };

        await useCase.ExecuteAsync(query, TestContext.Current.CancellationToken);

        Assert.Equal(
            [new SortOrder("id", SortDirection.Descending), new SortOrder("id", SortDirection.Ascending)],
            Assert.Single(gateway.ReceivedPages).Sort);
    }

    [Fact]
    public async Task RejectsASortOnAFieldTheEntityDoesNotHaveByItsPosition()
    {
        var gateway = new FakeGetWalletPageGateway(new PageResult<Wallet>([], 0, 20, 0));
        var useCase = new GetWalletPageUseCase(gateway);
        var query = new GetWalletPageQuery
        {
            Sort = [new SortOrder("id", SortDirection.Ascending), new SortOrder("rejected-field", SortDirection.Ascending)],
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal([new FieldViolation("sort[1]", "common.sort.field.unsupported", "Unsupported sort field.")], exception.Violations);
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAnInvalidPageAndSizeWithoutCallingTheGateway()
    {
        var gateway = new FakeGetWalletPageGateway(new PageResult<Wallet>([], 0, 20, 0));
        var useCase = new GetWalletPageUseCase(gateway);
        var query = new GetWalletPageQuery { Page = -1, Size = PageRequest.MaxSize + 1 };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([
            new FieldViolation("page", "common.paging.page.invalid", "Page index must be greater than or equal to zero."),
            new FieldViolation("size", "common.paging.size.too-large", "Page size must be less than or equal to 100."),
        ], exception.Violations);
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAFilterOnAFieldTheEntityDoesNotHaveByItsPosition()
    {
        var gateway = new FakeGetWalletPageGateway(new PageResult<Wallet>([], 0, 20, 0));
        var useCase = new GetWalletPageUseCase(gateway);
        var filter = new FilterExpression([
            new FilterCondition("id", FilterOperator.IsNotNull, []),
            new FilterCondition("rejected-field", FilterOperator.IsNull, []),
        ]);

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(new GetWalletPageQuery { Filter = filter }, TestContext.Current.CancellationToken));

        Assert.Equal([new FieldViolation("filter[1]", "common.filter.field.unsupported", "Unsupported filter field.")], exception.Violations);
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task ReportsPagingAndFilterViolationsTogether()
    {
        var gateway = new FakeGetWalletPageGateway(new PageResult<Wallet>([], 0, 20, 0));
        var useCase = new GetWalletPageUseCase(gateway);
        var filter = new FilterExpression([new FilterCondition("rejected-field", FilterOperator.IsNull, [])]);

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(new GetWalletPageQuery { Size = 0, Filter = filter }, TestContext.Current.CancellationToken));

        Assert.Equal([
            new FieldViolation("size", "common.paging.size.invalid", "Page size must be greater than zero."),
            new FieldViolation("filter[0]", "common.filter.field.unsupported", "Unsupported filter field."),
        ], exception.Violations);
    }

    [Fact]
    public async Task RejectsANullQuery()
    {
        var useCase = new GetWalletPageUseCase(new FakeGetWalletPageGateway(new PageResult<Wallet>([], 0, 20, 0)));

        await Assert.ThrowsAsync<ArgumentNullException>(
            () => useCase.ExecuteAsync(null!, TestContext.Current.CancellationToken));
    }

    private sealed class FakeGetWalletPageGateway : IGetWalletPageGateway
    {
        private readonly PageResult<Wallet> result;

        public FakeGetWalletPageGateway(PageResult<Wallet> result)
        {
            this.result = result;
        }

        public List<PageRequest> ReceivedPages { get; } = [];

        public List<FilterExpression> ReceivedFilters { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<PageResult<Wallet>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
        {
            ReceivedPages.Add(page);
            ReceivedFilters.Add(filter);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(result);
        }
    }
}
