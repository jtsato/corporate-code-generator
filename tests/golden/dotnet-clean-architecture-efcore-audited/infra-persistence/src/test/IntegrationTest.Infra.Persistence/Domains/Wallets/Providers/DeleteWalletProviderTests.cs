using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;using Io.Github.Jtsato.Walletservice.Core.Commons.Time;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Domains.Wallets.Providers;

public sealed class DeleteWalletProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private WalletRepository Repository() => database.Services.GetRequiredService<WalletRepository>();
    [Fact]
    public async Task RemovesTheStoredEntity()
    {
        var repository = Repository();
        var provider = new DeleteWalletProvider(repository, new FixedClock());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.True(result);
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
        Assert.NotNull(await repository.FindDeletedByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task ReturnsFalseForAnUnknownIdentifier()
    {
        var provider = new DeleteWalletProvider(Repository(), new FixedClock());

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken);

        Assert.False(result);
    }

    [Fact]
    public async Task KeepsTheDeletedIdentifierReserved()
    {
        var repository = Repository();
        var provider = new DeleteWalletProvider(repository, new FixedClock());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);
        await Assert.ThrowsAsync<global::Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions.ConflictException>(
            () => repository.AddAsync(Stored(), cancellationToken));

        var page = await new GetWalletPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([OtherModel()], page.Items);
    }

    [Fact]
    public async Task RemovesNothingWhenCanceled()
    {
        var repository = Repository();
        var provider = new DeleteWalletProvider(repository, new FixedClock());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), new CancellationToken(canceled: true)));

        Assert.Equal(Stored(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    private static WalletEntity Stored()
    {
        return new WalletEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }

    private static WalletEntity Other()
    {
        return new WalletEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Balance = 2.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }

    private static Wallet StoredModel()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }

    private static Wallet OtherModel()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Balance = 2.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }
    private sealed class FixedClock : IClock
    {
        public DateTimeOffset GetUtcNow() => new(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);
    }
}
