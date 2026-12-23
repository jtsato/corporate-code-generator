using System.Data.Common;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Database;

using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;


namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Commons;

public sealed class EfCoreTestDatabase : IAsyncDisposable
{
    private readonly SqliteConnection connection = new("Data Source=:memory:");
    private readonly FailingInserts failingInserts = new();
    private ServiceProvider provider = null!;
    private IServiceScope scope = null!;

    public ApplicationDbContext Context { get; private set; } = null!;

    public IServiceProvider Services => scope.ServiceProvider;

    public async ValueTask InitializeAsync()
    {
        await connection.OpenAsync();
        var services = new ServiceCollection();
        services.AddDbContext<ApplicationDbContext>(options => options.UseSqlite(connection).AddInterceptors(failingInserts));

        services.AddScoped<WalletRepository>();

        provider = services.BuildServiceProvider();
        scope = provider.CreateScope();
        Context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await Context.Database.EnsureCreatedAsync();
    }

    /// <summary>Makes a page that relies on the physical order of the rows visible to a test.</summary>
    public async Task ReverseUnorderedReadsAsync(CancellationToken cancellationToken) =>
        await Context.Database.ExecuteSqlRawAsync("PRAGMA reverse_unordered_selects = ON", cancellationToken);

    /// <summary>Every insert fails as PostgreSQL would with this SQLSTATE, which SQLite does not report.</summary>
    public void FailInsertsWith(string sqlState) => failingInserts.SqlState = sqlState;

    public async ValueTask DisposeAsync()
    {
        scope.Dispose();
        await provider.DisposeAsync();
        await connection.DisposeAsync();
    }

    private sealed class FailingInserts : DbCommandInterceptor
    {
        public string? SqlState { get; set; }

        public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
            DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default) =>
            SqlState is not null && command.CommandText.Contains("INSERT INTO", StringComparison.Ordinal)
                ? throw new DatabaseFailure(SqlState)
                : ValueTask.FromResult(result);
    }

    private sealed class DatabaseFailure(string sqlState) : DbException("The database failed.")
    {
        public override string SqlState => sqlState;
    }
}
