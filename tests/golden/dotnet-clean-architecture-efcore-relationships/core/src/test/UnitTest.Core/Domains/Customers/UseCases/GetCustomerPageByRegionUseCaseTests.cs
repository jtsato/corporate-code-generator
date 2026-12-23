using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;
using Io.Example.Diamond.Core.Domains.Customers.UseCases;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Customers.UseCases;

public sealed class GetCustomerPageByRegionUseCaseTests
{
    private static readonly PageResult<Customer> Page = new([], 1, 5, 0);

    [Fact]
    public async Task ReadsTheParentThenListsItsRecords()
    {
        var useCases = new FakeUseCases(found: true);
        var useCase = new GetCustomerPageByRegionUseCase(useCases, useCases);
        var cancellationToken = TestContext.Current.CancellationToken;

        var result = await useCase.ExecuteAsync(new GetCustomerPageByRegionQuery { RegionId = new Guid("00000000-0000-4000-8000-000000000001"), Page = 1, Size = 5 }, cancellationToken);

        Assert.Same(Page, result);
        Assert.Equal(new Guid("00000000-0000-4000-8000-000000000001"), Assert.Single(useCases.ParentQueries).Id);
        var received = Assert.Single(useCases.PageQueries);
        Assert.Equal(1, received.Page);
        Assert.Equal(5, received.Size);
        AssertIsOfParent(Assert.Single(received.Filter!.Conditions));
        Assert.Equal([cancellationToken, cancellationToken], useCases.CancellationTokens);
    }

    [Fact]
    public async Task KeepsTheFilterAndTheSortOfTheCallerBeforeTheParentCondition()
    {
        var useCases = new FakeUseCases(found: true);
        var useCase = new GetCustomerPageByRegionUseCase(useCases, useCases);
        var condition = new FilterCondition("id", FilterOperator.IsNotNull, []);
        SortOrder[] sort = [new SortOrder("id", SortDirection.Descending)];

        await useCase.ExecuteAsync(
            new GetCustomerPageByRegionQuery { RegionId = new Guid("00000000-0000-4000-8000-000000000001"), Filter = new FilterExpression([condition]), Sort = sort },
            TestContext.Current.CancellationToken);

        var received = Assert.Single(useCases.PageQueries);
        Assert.Equal(2, received.Filter!.Conditions.Count);
        Assert.Same(condition, received.Filter.Conditions[0]);
        AssertIsOfParent(received.Filter.Conditions[1]);
        Assert.Same(sort, received.Sort);
    }

    [Fact]
    public async Task ReportsAMissingParentWithoutListingRecords()
    {
        var useCases = new FakeUseCases(found: false);
        var useCase = new GetCustomerPageByRegionUseCase(useCases, useCases);

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(new GetCustomerPageByRegionQuery { RegionId = new Guid("00000000-0000-4000-8000-000000000001") }, TestContext.Current.CancellationToken));

        Assert.Equal("region.not-found", exception.MessageKey);
        Assert.Empty(useCases.PageQueries);
    }

    [Fact]
    public async Task RejectsAMissingIdentifierAndAnInvalidPageBeforeReadingTheParent()
    {
        var useCases = new FakeUseCases(found: true);
        var useCase = new GetCustomerPageByRegionUseCase(useCases, useCases);

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(new GetCustomerPageByRegionQuery { Page = -1 }, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("regionId", "common.identifier.required", "Identifier is required."),
                new FieldViolation("page", "common.paging.page.invalid", "Page index must be greater than or equal to zero."),
            ],
            exception.Violations);
        Assert.Empty(useCases.ParentQueries);
    }

    [Fact]
    public async Task RejectsANullQuery()
    {
        var useCases = new FakeUseCases(found: true);

        await Assert.ThrowsAsync<ArgumentNullException>(
            () => new GetCustomerPageByRegionUseCase(useCases, useCases).ExecuteAsync(null!, TestContext.Current.CancellationToken));
    }

    private static void AssertIsOfParent(FilterCondition condition)
    {
        Assert.Equal("regionId", condition.Field);
        Assert.Equal(FilterOperator.Equal, condition.Operator);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], condition.Values);
    }

    private sealed class FakeUseCases(bool found) : IGetRegionByIdUseCase, IGetCustomerPageUseCase
    {
        public List<GetRegionByIdQuery> ParentQueries { get; } = [];

        public List<GetCustomerPageQuery> PageQueries { get; } = [];

        public List<CancellationToken> CancellationTokens { get; } = [];

        public Task<Region> ExecuteAsync(GetRegionByIdQuery query, CancellationToken cancellationToken)
        {
            ParentQueries.Add(query);
            CancellationTokens.Add(cancellationToken);

            return found
                ? Task.FromResult(new Region
                {
                    Id = new Guid("00000000-0000-4000-8000-000000000001"),
                    Name = "sample",
                })
                : Task.FromException<Region>(new NotFoundException("region.not-found", "Region was not found."));
        }

        public Task<PageResult<Customer>> ExecuteAsync(GetCustomerPageQuery query, CancellationToken cancellationToken)
        {
            PageQueries.Add(query);
            CancellationTokens.Add(cancellationToken);

            return Task.FromResult(Page);
        }
    }
}
