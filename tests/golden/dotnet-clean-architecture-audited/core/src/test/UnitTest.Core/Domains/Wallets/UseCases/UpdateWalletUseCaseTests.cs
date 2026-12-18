using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;using Io.Github.Jtsato.Walletservice.Core.Commons.Time;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.UnitTest.Core.Domains.Wallets.UseCases;

public sealed class UpdateWalletUseCaseTests
{
    [Fact]
    public async Task ReplacesTheEntityThroughTheGateway()
    {
        var gateway = new FakeUpdateWalletGateway(found: true);
        var useCase = new UpdateWalletUseCase(gateway, new FixedClock());
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new UpdateWalletCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 2.5m,
        };
        var expected = new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 2.5m,            CreatedAt = null,
            UpdatedAt = FixedClock.Timestamp,
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayReplacesNothing()
    {
        var gateway = new FakeUpdateWalletGateway(found: false);
        var useCase = new UpdateWalletUseCase(gateway, new FixedClock());
        var command = new UpdateWalletCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
        };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("wallet.not-found", exception.MessageKey);
        Assert.Equal("Wallet was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeUpdateWalletGateway(found: true);
        var useCase = new UpdateWalletUseCase(gateway, new FixedClock());
        var command = new UpdateWalletCommand
        {
            Id = null,
            Balance = 1.5m,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    [Fact]
    public async Task RejectsAMissingBalance()
    {
        var gateway = new FakeUpdateWalletGateway(found: true);
        var useCase = new UpdateWalletUseCase(gateway, new FixedClock());
        var command = new UpdateWalletCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = null,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("balance", "wallet.balance.required", "Balance is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeUpdateWalletGateway : IUpdateWalletGateway
    {
        private readonly bool found;

        public FakeUpdateWalletGateway(bool found)
        {
            this.found = found;
        }

        public List<Wallet> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Wallet?> ExecuteAsync(Wallet entity, CancellationToken cancellationToken)
        {
            Received.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult<Wallet?>(found ? entity : null);
        }
    }
    private sealed class FixedClock : IClock
    {
        public static readonly DateTimeOffset Timestamp = new(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);

        public DateTimeOffset GetUtcNow() => Timestamp;
    }
}
