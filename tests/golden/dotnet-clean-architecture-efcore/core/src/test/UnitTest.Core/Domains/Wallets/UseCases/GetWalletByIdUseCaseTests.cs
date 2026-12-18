using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.UnitTest.Core.Domains.Wallets.UseCases;

public sealed class GetWalletByIdUseCaseTests
{
    [Fact]
    public async Task ReturnsTheEntityTheGatewayFound()
    {
        var expected = new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
        };
        var gateway = new FakeGetWalletByIdGateway(expected);
        var useCase = new GetWalletByIdUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var query = new GetWalletByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var result = await useCase.ExecuteAsync(query, cancellationToken);

        Assert.Same(expected, result);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayFindsNothing()
    {
        var gateway = new FakeGetWalletByIdGateway(null);
        var useCase = new GetWalletByIdUseCase(gateway);
        var query = new GetWalletByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal("wallet.not-found", exception.MessageKey);
        Assert.Equal("Wallet was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeGetWalletByIdGateway(null);
        var useCase = new GetWalletByIdUseCase(gateway);
        var query = new GetWalletByIdQuery { Id = null };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeGetWalletByIdGateway : IGetWalletByIdGateway
    {
        private readonly Wallet? found;

        public FakeGetWalletByIdGateway(Wallet? found)
        {
            this.found = found;
        }

        public List<Guid> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Wallet?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(found);
        }
    }
}
