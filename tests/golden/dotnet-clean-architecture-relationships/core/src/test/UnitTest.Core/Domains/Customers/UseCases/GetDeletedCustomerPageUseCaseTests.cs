using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Customers.UseCases;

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
