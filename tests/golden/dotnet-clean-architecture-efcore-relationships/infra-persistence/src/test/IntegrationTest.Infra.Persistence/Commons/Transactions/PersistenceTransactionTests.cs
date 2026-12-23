using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Database;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons.Transactions;

public sealed class PersistenceTransactionTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    private PersistenceTransaction Transaction => database.Services.GetRequiredService<PersistenceTransaction>();

    public async ValueTask InitializeAsync()
    {
        await database.InitializeAsync();
        await database.Context.Database.ExecuteSqlRawAsync("CREATE TABLE probe (id INTEGER)", Token);
    }

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    [Fact]
    public async Task CommitsAWorkThatEnds()
    {
        Assert.Equal(1, await Transaction.ExecuteAsync(InsertAsync, Token));

        Assert.Null(database.Context.Database.CurrentTransaction);
        Assert.Equal(1, await CountAsync());
    }

    [Fact]
    public async Task UndoesEveryWriteOfAWorkThatFails()
    {
        await Assert.ThrowsAsync<InvalidOperationException>(() => Transaction.ExecuteAsync<int>(async () =>
        {
            await InsertAsync();
            throw new InvalidOperationException("The work failed.");
        }, Token));

        Assert.Null(database.Context.Database.CurrentTransaction);
        Assert.Equal(0, await CountAsync());
    }

    [Fact]
    public async Task RejectsATransactionInsideAnother()
    {
        await Assert.ThrowsAsync<InvalidOperationException>(
            () => Transaction.ExecuteAsync(() => Transaction.ExecuteAsync(InsertAsync, Token), Token));

        Assert.Equal(0, await CountAsync());
    }

    [Fact]
    public async Task RejectsAnUnknownDatabaseProviderBeforeAnyWork()
    {
        await using var context = new ApplicationDbContext(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlite("Data Source=:memory:")
            .ReplaceService<IDatabaseProvider, UnknownProvider>()
            .ConfigureWarnings(warnings => warnings.Ignore(CoreEventId.ManyServiceProvidersCreatedWarning))
            .Options);
        var ran = false;

        var exception = await Assert.ThrowsAsync<NotSupportedException>(
            () => new PersistenceTransaction(context).ExecuteAsync(() => Task.FromResult(ran = true), Token));

        Assert.Contains("'Unknown'", exception.Message, StringComparison.Ordinal);
        Assert.False(ran);
    }

    private Task<int> InsertAsync() => database.Context.Database.ExecuteSqlRawAsync("INSERT INTO probe VALUES (1)", Token);

    private Task<int> CountAsync() => database.Context.Database.SqlQueryRaw<int>("SELECT COUNT(*) AS Value FROM probe").SingleAsync(Token);

    private sealed class UnknownProvider : IDatabaseProvider
    {
        public string Name => "Unknown";

        public string? Version => null;

        public bool IsConfigured(IDbContextOptions options) => true;
    }
}
