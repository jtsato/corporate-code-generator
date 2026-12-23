using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Regions.UseCases;

public sealed class GetDeletedRegionByIdUseCaseTests
{
    [Fact]
    public async Task ReturnsTheTombstoneFromTheGateway()
    {
        var tombstone = new RegionTombstone
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            DeletedAt = DateTimeOffset.UtcNow,
        };
        var gateway = new FakeGateway(tombstone);
        var result = await new GetDeletedRegionByIdUseCase(gateway).ExecuteAsync(
            new GetDeletedRegionByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") },
            TestContext.Current.CancellationToken);
        Assert.Same(tombstone, result);
    }

    private sealed class FakeGateway(RegionTombstone? result) : IGetDeletedRegionByIdGateway
    {
        public Task<RegionTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult(result);
    }
}
