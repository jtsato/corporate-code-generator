using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Domains.Wallets.Providers;

public sealed class CreateWalletProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private WalletRepository Repository() => database.Services.GetRequiredService<WalletRepository>();
    [Fact]
    public async Task StoresTheEntityThroughTheRepository()
    {
        var repository = Repository();
        var provider = new CreateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
        var expected = new WalletEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };

        var result = await provider.ExecuteAsync(model, cancellationToken);

        Assert.Equal(model, result);
        Assert.Equal(expected, await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task RejectsAnIdentifierAlreadyStored()
    {
        var repository = Repository();
        var provider = new CreateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
        await provider.ExecuteAsync(model, cancellationToken);

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(model, cancellationToken));

        Assert.Equal("wallet.already-exists", exception.MessageKey);
        Assert.Equal("Wallet already exists.", exception.Message);
        Assert.Equal(["id", "balance"], exception.Violations.Select(violation => violation.Field));
        Assert.All(exception.Violations, violation => Assert.Equal("common.conflict.value.duplicate", violation.MessageKey));
    }

    [Fact]
    public async Task RejectsADuplicateValueOfBalance()
    {
        var repository = Repository();
        var provider = new CreateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await provider.ExecuteAsync(new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(new Wallet
            {
                Id = new Guid("00000000-0000-4000-8000-000000000002"),
                Balance = 1.5m,
                CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
                UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            }, cancellationToken));

        Assert.Equal(["balance"], exception.Violations.Select(violation => violation.Field));
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000002"), cancellationToken));
    }

    [Fact]
    public async Task ReportsAValueStoredAfterTheCheckAsAConflict()
    {
        var provider = new CreateWalletProvider(Repository());
        database.FailInsertsWith("23505");

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(Sample(), TestContext.Current.CancellationToken));

        Assert.Equal("wallet.already-exists", exception.MessageKey);
    }

    [Fact]
    public async Task DoesNotReportAnotherDatabaseFailureAsAConflict()
    {
        var provider = new CreateWalletProvider(Repository());
        database.FailInsertsWith("42703");

        await Assert.ThrowsAsync<global::Microsoft.EntityFrameworkCore.DbUpdateException>(
            () => provider.ExecuteAsync(Sample(), TestContext.Current.CancellationToken));
    }

    private static Wallet Sample() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Balance = 1.5m,
        CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
    };

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = Repository();
        var provider = new CreateWalletProvider(repository);
        var model = new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(model, new CancellationToken(canceled: true)));

        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken));
    }
}
