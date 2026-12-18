using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;using Io.Github.Jtsato.Walletservice.Core.Commons.Time;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.UnitTest.Core.Domains.Wallets.UseCases;

public sealed class PatchWalletUseCaseTests
{
    [Fact]
    public async Task AppliesTheSuppliedValueAndKeepsTheRest()
    {
        var gateway = new FakePatchWalletGateways(Stored());
        var useCase = new PatchWalletUseCase(gateway, gateway, new FixedClock());
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new PatchWalletCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 2.5m,
            BalanceProvided = true,
        };
        var expected = new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 2.5m,            CreatedAt = null,
            UpdatedAt = FixedClock.Timestamp,
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Updated);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task RejectsBalanceSuppliedAsNull()
    {
        var gateway = new FakePatchWalletGateways(Stored());
        var useCase = new PatchWalletUseCase(gateway, gateway, new FixedClock());
        var command = new PatchWalletCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = null,
            BalanceProvided = true,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("balance", "wallet.balance.required", "Balance is required."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task RejectsAnEmptyPatch()
    {
        var gateway = new FakePatchWalletGateways(Stored());
        var useCase = new PatchWalletUseCase(gateway, gateway, new FixedClock());
        var command = new PatchWalletCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("command", "common.patch.field.required", "At least one field must be provided."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakePatchWalletGateways(Stored());
        var useCase = new PatchWalletUseCase(gateway, gateway, new FixedClock());
        var command = new PatchWalletCommand
        {
            Balance = 2.5m,
            BalanceProvided = true,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("id", "common.identifier.required", "Identifier is required."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheEntityIsNotStored()
    {
        var gateway = new FakePatchWalletGateways(null);
        var useCase = new PatchWalletUseCase(gateway, gateway, new FixedClock());
        var command = new PatchWalletCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 2.5m,
            BalanceProvided = true,
        };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("wallet.not-found", exception.MessageKey);
        Assert.Equal("Wallet was not found.", exception.Message);
        Assert.Empty(gateway.Updated);
    }

    private static Wallet Stored()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
        };
    }

    private sealed class FakePatchWalletGateways : IGetWalletByIdGateway, IUpdateWalletGateway
    {
        private readonly Wallet? stored;

        public FakePatchWalletGateways(Wallet? stored)
        {
            this.stored = stored;
        }

        public List<Wallet> Updated { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        Task<Wallet?> IGetWalletByIdGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            return Task.FromResult(stored);
        }

        Task<Wallet?> IUpdateWalletGateway.ExecuteAsync(Wallet entity, CancellationToken cancellationToken)
        {
            Updated.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult<Wallet?>(entity);
        }
    }
    private sealed class FixedClock : IClock
    {
        public static readonly DateTimeOffset Timestamp = new(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);

        public DateTimeOffset GetUtcNow() => Timestamp;
    }
}
