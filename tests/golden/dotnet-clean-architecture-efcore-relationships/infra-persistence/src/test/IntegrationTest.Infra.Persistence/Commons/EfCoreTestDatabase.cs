using System.Data.Common;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.Infra.Persistence.Database;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;

using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;

using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;


namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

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
        services.AddScoped<PersistenceTransaction>();

        services.AddScoped<RegionRepository>();

        services.AddScoped<CustomerRepository>();

        services.AddScoped<OrderRepository>();

        provider = services.BuildServiceProvider();
        scope = provider.CreateScope();
        Context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await Context.Database.EnsureCreatedAsync();
    }


    public async ValueTask InitializeWithParentsOfCustomerAsync()
    {
        await InitializeAsync();
        await AddParentsOfCustomerAsync(Context);
    }

    /// <summary>Stores every record a sample of Customer points to, directly or not.</summary>
    public static async Task AddParentsOfCustomerAsync(ApplicationDbContext context)
    {
        context.Add(new RegionEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        });
        context.Add(new RegionEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
        });
        await context.SaveChangesAsync();
        context.ChangeTracker.Clear();
    }


    public async ValueTask InitializeWithParentsOfOrderAsync()
    {
        await InitializeAsync();
        await AddParentsOfOrderAsync(Context);
    }

    /// <summary>Stores every record a sample of Order points to, directly or not.</summary>
    public static async Task AddParentsOfOrderAsync(ApplicationDbContext context)
    {
        context.Add(new RegionEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        });
        context.Add(new RegionEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
        });
        context.Add(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        });
        context.Add(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        });
        await context.SaveChangesAsync();
        context.ChangeTracker.Clear();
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
