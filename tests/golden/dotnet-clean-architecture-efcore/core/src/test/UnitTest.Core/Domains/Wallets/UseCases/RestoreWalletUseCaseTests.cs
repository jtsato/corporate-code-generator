using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.UnitTest.Core.Domains.Wallets.UseCases;

public sealed class RestoreWalletUseCaseTests
{
    [Fact]
    public async Task RestoresThroughTheGateway()
    {
        var gateway = new FakeGateway(true);
        await new RestoreWalletUseCase(gateway).ExecuteAsync(
            new RestoreWalletCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") },
            TestContext.Current.CancellationToken);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
    }

    private sealed class FakeGateway(bool result) : IRestoreWalletGateway
    {
        public List<Guid> Received { get; } = [];
        public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            return Task.FromResult(result);
        }
    }
}
