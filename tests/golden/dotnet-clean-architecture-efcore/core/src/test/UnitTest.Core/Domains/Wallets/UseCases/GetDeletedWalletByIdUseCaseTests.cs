using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.UnitTest.Core.Domains.Wallets.UseCases;

public sealed class GetDeletedWalletByIdUseCaseTests
{
    [Fact]
    public async Task ReturnsTheTombstoneFromTheGateway()
    {
        var tombstone = new WalletTombstone
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            DeletedAt = DateTimeOffset.UtcNow,
        };
        var gateway = new FakeGateway(tombstone);
        var result = await new GetDeletedWalletByIdUseCase(gateway).ExecuteAsync(
            new GetDeletedWalletByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") },
            TestContext.Current.CancellationToken);
        Assert.Same(tombstone, result);
    }

    private sealed class FakeGateway(WalletTombstone? result) : IGetDeletedWalletByIdGateway
    {
        public Task<WalletTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult(result);
    }
}
