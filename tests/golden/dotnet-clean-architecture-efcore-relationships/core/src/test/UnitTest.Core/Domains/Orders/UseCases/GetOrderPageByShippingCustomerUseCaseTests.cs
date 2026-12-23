using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;
using Io.Example.Diamond.Core.Domains.Orders.UseCases;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;
using Io.Example.Diamond.Core.Domains.Customers.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Orders.UseCases;

public sealed class GetOrderPageByShippingCustomerUseCaseTests
{
    private static readonly PageResult<Order> Page = new([], 1, 5, 0);

    [Fact]
    public async Task ReadsTheParentThenListsItsRecords()
    {
        var useCases = new FakeUseCases(found: true);
        var useCase = new GetOrderPageByShippingCustomerUseCase(useCases, useCases);
        var cancellationToken = TestContext.Current.CancellationToken;

        var result = await useCase.ExecuteAsync(new GetOrderPageByShippingCustomerQuery { ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"), Page = 1, Size = 5 }, cancellationToken);

        Assert.Same(Page, result);
        Assert.Equal(new Guid("00000000-0000-4000-8000-000000000002"), Assert.Single(useCases.ParentQueries).Id);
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
        var useCase = new GetOrderPageByShippingCustomerUseCase(useCases, useCases);
        var condition = new FilterCondition("id", FilterOperator.IsNotNull, []);
        SortOrder[] sort = [new SortOrder("id", SortDirection.Descending)];

        await useCase.ExecuteAsync(
            new GetOrderPageByShippingCustomerQuery { ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"), Filter = new FilterExpression([condition]), Sort = sort },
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
        var useCase = new GetOrderPageByShippingCustomerUseCase(useCases, useCases);

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(new GetOrderPageByShippingCustomerQuery { ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002") }, TestContext.Current.CancellationToken));

        Assert.Equal("customer.not-found", exception.MessageKey);
        Assert.Empty(useCases.PageQueries);
    }

    [Fact]
    public async Task RejectsAMissingIdentifierAndAnInvalidPageBeforeReadingTheParent()
    {
        var useCases = new FakeUseCases(found: true);
        var useCase = new GetOrderPageByShippingCustomerUseCase(useCases, useCases);

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(new GetOrderPageByShippingCustomerQuery { Page = -1 }, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("shippingCustomerId", "common.identifier.required", "Identifier is required."),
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
            () => new GetOrderPageByShippingCustomerUseCase(useCases, useCases).ExecuteAsync(null!, TestContext.Current.CancellationToken));
    }

    private static void AssertIsOfParent(FilterCondition condition)
    {
        Assert.Equal("shippingCustomerId", condition.Field);
        Assert.Equal(FilterOperator.Equal, condition.Operator);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000002")], condition.Values);
    }

    private sealed class FakeUseCases(bool found) : IGetCustomerByIdUseCase, IGetOrderPageUseCase
    {
        public List<GetCustomerByIdQuery> ParentQueries { get; } = [];

        public List<GetOrderPageQuery> PageQueries { get; } = [];

        public List<CancellationToken> CancellationTokens { get; } = [];

        public Task<Customer> ExecuteAsync(GetCustomerByIdQuery query, CancellationToken cancellationToken)
        {
            ParentQueries.Add(query);
            CancellationTokens.Add(cancellationToken);

            return found
                ? Task.FromResult(new Customer
                {
                    Id = new Guid("00000000-0000-4000-8000-000000000002"),
                    Name = "sample-2",
                    RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
                })
                : Task.FromException<Customer>(new NotFoundException("customer.not-found", "Customer was not found."));
        }

        public Task<PageResult<Order>> ExecuteAsync(GetOrderPageQuery query, CancellationToken cancellationToken)
        {
            PageQueries.Add(query);
            CancellationTokens.Add(cancellationToken);

            return Task.FromResult(Page);
        }
    }
}
