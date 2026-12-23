using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Orders.UseCases;

public sealed class RestoreOrderUseCaseTests
{
    [Fact]
    public async Task RestoresThroughTheGateway()
    {
        var gateway = new FakeGateway(true);
        await new RestoreOrderUseCase(gateway).ExecuteAsync(
            new RestoreOrderCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") },
            TestContext.Current.CancellationToken);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
    }

    private sealed class FakeGateway(bool result) : IRestoreOrderGateway
    {
        public List<Guid> Received { get; } = [];
        public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            return Task.FromResult(result);
        }
    }
}
