using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.UnitTest.Core.Domains.Wallets.UseCases;

public sealed class DeleteWalletUseCaseTests
{
    [Fact]
    public async Task DeletesTheEntityThroughTheGateway()
    {
        var gateway = new FakeDeleteWalletGateway(deleted: true);
        var useCase = new DeleteWalletUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new DeleteWalletCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayDeletesNothing()
    {
        var gateway = new FakeDeleteWalletGateway(deleted: false);
        var useCase = new DeleteWalletUseCase(gateway);
        var command = new DeleteWalletCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("wallet.not-found", exception.MessageKey);
        Assert.Equal("Wallet was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeDeleteWalletGateway(deleted: true);
        var useCase = new DeleteWalletUseCase(gateway);
        var command = new DeleteWalletCommand { Id = null };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeDeleteWalletGateway : IDeleteWalletGateway
    {
        private readonly bool deleted;

        public FakeDeleteWalletGateway(bool deleted)
        {
            this.deleted = deleted;
        }

        public List<Guid> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(deleted);
        }
    }
}
