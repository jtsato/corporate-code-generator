using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Domains.Wallets.Providers;

public sealed class RestoreWalletProviderTests
{
    [Fact]
    public async Task RestoresADeletedEntity()
    {
        var repository = new WalletRepository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);

        var result = await new RestoreWalletProvider(repository).ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.True(result);
        Assert.NotNull(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
        Assert.Null(await repository.FindDeletedByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    private static WalletEntity Stored() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Balance = 1.5m,
        CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
    };
}
