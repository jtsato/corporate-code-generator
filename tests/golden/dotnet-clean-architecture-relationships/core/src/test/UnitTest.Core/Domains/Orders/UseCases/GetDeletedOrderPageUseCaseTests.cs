using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Orders.UseCases;

public sealed class GetDeletedOrderPageUseCaseTests
{
    [Fact]
    public async Task PassesTheDeletedPageToTheGateway()
    {
        var expected = new PageResult<OrderTombstone>([], 0, 20, 0);
        var gateway = new FakeGateway(expected);
        var result = await new GetDeletedOrderPageUseCase(gateway).ExecuteAsync(
            new GetDeletedOrderPageQuery { Page = 0, Size = 20 },
            TestContext.Current.CancellationToken);
        Assert.Same(expected, result);
    }

    private sealed class FakeGateway(PageResult<OrderTombstone> result) : IGetDeletedOrderPageGateway
    {
        public Task<PageResult<OrderTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken) => Task.FromResult(result);
    }
}
