using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Regions.UseCases;

public sealed class GetDeletedRegionPageUseCaseTests
{
    [Fact]
    public async Task PassesTheDeletedPageToTheGateway()
    {
        var expected = new PageResult<RegionTombstone>([], 0, 20, 0);
        var gateway = new FakeGateway(expected);
        var result = await new GetDeletedRegionPageUseCase(gateway).ExecuteAsync(
            new GetDeletedRegionPageQuery { Page = 0, Size = 20 },
            TestContext.Current.CancellationToken);
        Assert.Same(expected, result);
    }

    private sealed class FakeGateway(PageResult<RegionTombstone> result) : IGetDeletedRegionPageGateway
    {
        public Task<PageResult<RegionTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken) => Task.FromResult(result);
    }
}
