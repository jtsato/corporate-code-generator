using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Domains.Wallets.Providers;

public sealed class GetDeletedWalletPageProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();
    public async ValueTask InitializeAsync() => await database.InitializeAsync();
    public async ValueTask DisposeAsync() => await database.DisposeAsync();
    private WalletRepository Repository() => database.Services.GetRequiredService<WalletRepository>();
    [Fact]
    public async Task PagesDeletedTombstonesOnly()
    {
        var repository = Repository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(new WalletEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);

        var result = await new GetDeletedWalletPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        Assert.Single(result.Items);
        Assert.Equal(new Guid("00000000-0000-4000-8000-000000000001"), result.Items[0].Id);
    }

    [Fact]
    public async Task KeepsTheOrderWhateverTheDatabaseReadsFirst()
    {
        var repository = Repository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(new WalletEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Balance = 2.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);
        await repository.AddAsync(new WalletEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000002"), DateTimeOffset.UtcNow, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);
        var provider = new GetDeletedWalletPageProvider(repository);
        var before = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        // SQLite then returns the rows of a query without an order the other way round.
        await database.ReverseUnorderedReadsAsync(cancellationToken);
        var after = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        Assert.Equal(2, before.Items.Count);
        Assert.Equal(before.Items, after.Items);
        Assert.Empty((await provider.ExecuteAsync(new PageRequest(67108864, 64), FilterExpression.Empty, cancellationToken)).Items);
    }
}
