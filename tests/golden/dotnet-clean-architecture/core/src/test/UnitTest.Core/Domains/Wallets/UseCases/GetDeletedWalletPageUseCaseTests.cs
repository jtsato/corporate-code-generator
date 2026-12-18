using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.UnitTest.Core.Domains.Wallets.UseCases;

public sealed class GetDeletedWalletPageUseCaseTests
{
    [Fact]
    public async Task PassesTheDeletedPageToTheGateway()
    {
        var expected = new PageResult<WalletTombstone>([], 0, 20, 0);
        var gateway = new FakeGateway(expected);
        var result = await new GetDeletedWalletPageUseCase(gateway).ExecuteAsync(
            new GetDeletedWalletPageQuery { Page = 0, Size = 20 },
            TestContext.Current.CancellationToken);
        Assert.Same(expected, result);
    }

    private sealed class FakeGateway(PageResult<WalletTombstone> result) : IGetDeletedWalletPageGateway
    {
        public Task<PageResult<WalletTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken) => Task.FromResult(result);
    }
}
