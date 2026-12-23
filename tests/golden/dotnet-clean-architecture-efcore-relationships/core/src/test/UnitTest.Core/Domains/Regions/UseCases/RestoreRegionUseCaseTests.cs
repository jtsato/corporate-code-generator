using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Regions.UseCases;

public sealed class RestoreRegionUseCaseTests
{
    [Fact]
    public async Task RestoresThroughTheGateway()
    {
        var gateway = new FakeGateway(true);
        await new RestoreRegionUseCase(gateway).ExecuteAsync(
            new RestoreRegionCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") },
            TestContext.Current.CancellationToken);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
    }

    private sealed class FakeGateway(bool result) : IRestoreRegionGateway
    {
        public List<Guid> Received { get; } = [];
        public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            return Task.FromResult(result);
        }
    }
}
