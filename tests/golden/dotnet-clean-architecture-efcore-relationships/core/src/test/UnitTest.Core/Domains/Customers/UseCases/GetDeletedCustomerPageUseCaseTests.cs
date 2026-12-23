using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;
using Io.Example.Diamond.Core.Domains.Customers.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Customers.UseCases;

public sealed class GetDeletedCustomerPageUseCaseTests
{
    [Fact]
    public async Task PassesTheDeletedPageToTheGateway()
    {
        var expected = new PageResult<CustomerTombstone>([], 0, 20, 0);
        var gateway = new FakeGateway(expected);
        var result = await new GetDeletedCustomerPageUseCase(gateway).ExecuteAsync(
            new GetDeletedCustomerPageQuery { Page = 0, Size = 20 },
            TestContext.Current.CancellationToken);
        Assert.Same(expected, result);
    }

    private sealed class FakeGateway(PageResult<CustomerTombstone> result) : IGetDeletedCustomerPageGateway
    {
        public Task<PageResult<CustomerTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken) => Task.FromResult(result);
    }
}
