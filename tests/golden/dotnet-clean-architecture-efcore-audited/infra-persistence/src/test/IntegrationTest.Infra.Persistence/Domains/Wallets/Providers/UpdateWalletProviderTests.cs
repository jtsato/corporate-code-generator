using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Domains.Wallets.Providers;

public sealed class UpdateWalletProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private WalletRepository Repository() => database.Services.GetRequiredService<WalletRepository>();
    [Fact]
    public async Task ReplacesTheStoredEntity()
    {
        var repository = Repository();
        var provider = new UpdateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        var model = Updated();

        var result = await provider.ExecuteAsync(model, cancellationToken);

        Assert.Equal(model, result);
        Assert.Equal(StoredUpdated(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task ReturnsNullForAnUnknownIdentifier()
    {
        var repository = Repository();
        var provider = new UpdateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;

        var result = await provider.ExecuteAsync(Updated(), cancellationToken);

        Assert.Null(result);
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task KeepsTheInsertionPositionOfTheReplacedEntity()
    {
        var repository = Repository();
        var provider = new UpdateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(StoredModel(), cancellationToken);

        var page = await new GetWalletPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([StoredModel(), OtherModel()], page.Items);
    }

    [Fact]
    public async Task AcceptsTheOwnUniqueValues()
    {
        var repository = Repository();
        var provider = new UpdateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        var result = await provider.ExecuteAsync(StoredModel(), cancellationToken);

        Assert.Equal(StoredModel(), result);
    }

    [Fact]
    public async Task RejectsTheUniqueValuesOfAnotherEntity()
    {
        var repository = Repository();
        var provider = new UpdateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(Candidate(), cancellationToken));

        Assert.Equal("wallet.already-exists", exception.MessageKey);
        Assert.Equal(["balance"], exception.Violations.Select(violation => violation.Field));
        Assert.Equal(Other(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000002"), cancellationToken));
    }

    [Fact]
    public async Task AnswersNullForAnUnknownIdentifierBeforeReportingAConflict()
    {
        var repository = Repository();
        var provider = new UpdateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        var result = await provider.ExecuteAsync(Candidate(), cancellationToken);

        Assert.Null(result);
    }

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = Repository();
        var provider = new UpdateWalletProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(Updated(), new CancellationToken(canceled: true)));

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

    private static WalletEntity StoredUpdated()
    {
        return new WalletEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 2.5m,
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
    private static Wallet Candidate()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Balance = 1.5m,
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

    private static Wallet Updated()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 2.5m,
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
}
