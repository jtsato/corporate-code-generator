using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Time;
using Io.Example.Diamond.Infra.Persistence.Database;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

/// <summary>
/// A PostgreSQL database that exists only during one test, with a random name, on
/// the server of <c>POSTGRES_TEST_CONNECTION</c>. The database that variable
/// names, if any, is only connected to, never changed.
/// </summary>
public sealed class PostgreSqlTestDatabase : IAsyncDisposable
{
    public const string SkipReason = "POSTGRES_TEST_CONNECTION does not name a PostgreSQL server where the user may create databases.";

    private readonly string name = $"race_{Guid.NewGuid():N}";
    private ServiceProvider? provider;
    private bool created;

    public static bool IsConfigured => !string.IsNullOrWhiteSpace(ServerConnection);

    private static string? ServerConnection => Environment.GetEnvironmentVariable("POSTGRES_TEST_CONNECTION");

    /// <summary>Creates the database, its schema and the records every test of a class starts with.</summary>
    public async Task InitializeAsync(Func<IServiceProvider, Task> seed)
    {
        await ExecuteOnServerAsync($"CREATE DATABASE {name}");
        created = true;
        try
        {
            await CreateSchemaAsync();
            await RequestAsync(async services =>
            {
                await seed(services);

                return true;
            });
        }
        catch
        {
            // xUnit does not dispose of a test it could not initialize.
            await DisposeAsync();
            throw;
        }
    }

    private async Task CreateSchemaAsync()
    {
        // A request that waits for a lock longer than this fails its test instead of holding it.
        var connection = new NpgsqlConnectionStringBuilder(ServerConnection) { Database = name, CommandTimeout = 20 }.ConnectionString;
        var services = new ServiceCollection();
        services.AddDbContext<ApplicationDbContext>(options => options.UseNpgsql(connection));
        services.AddSingleton<IClock, FixedClock>();
        services.AddScoped<PersistenceTransaction>();
        services.AddScoped<RegionRepository>();
        services.AddScoped<CustomerRepository>();
        services.AddScoped<OrderRepository>();
        provider = services.BuildServiceProvider();
        await RequestAsync(services => services.GetRequiredService<ApplicationDbContext>().Database.EnsureCreatedAsync());
    }

    /// <summary>Runs work as one request does: in a scope and on a connection of its own.</summary>
    public async Task<TResult> RequestAsync<TResult>(Func<IServiceProvider, Task<TResult>> work)
    {
        await using var scope = provider!.CreateAsyncScope();

        return await work(scope.ServiceProvider);
    }

    /// <summary>
    /// Starts two requests at once and tells which of them succeeded. A request that a rule
    /// refuses did not; any other failure, such as a deadlock, ends the test.
    /// </summary>
    public async Task<(bool First, bool Second)> RaceAsync(Func<IServiceProvider, Task> first, Func<IServiceProvider, Task> second)
    {
        await using var firstScope = provider!.CreateAsyncScope();
        await using var secondScope = provider!.CreateAsyncScope();
        // Connected before the start, so neither request begins late.
        await firstScope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.OpenConnectionAsync();
        await secondScope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.OpenConnectionAsync();
        var results = await Task.WhenAll(
            Task.Run(() => SucceedsAsync(first, firstScope.ServiceProvider)),
            Task.Run(() => SucceedsAsync(second, secondScope.ServiceProvider)));

        return (results[0], results[1]);
    }

    public async ValueTask DisposeAsync()
    {
        if (provider is not null) await provider.DisposeAsync();
        if (created) await ExecuteOnServerAsync($"DROP DATABASE {name} WITH (FORCE)");
    }

    private static async Task<bool> SucceedsAsync(Func<IServiceProvider, Task> request, IServiceProvider services)
    {
        try
        {
            await request(services);

            return true;
        }
        catch (Exception exception) when (exception is NotFoundException or ConflictException)
        {
            return false;
        }
    }

    private static async Task ExecuteOnServerAsync(string sql)
    {
        await using var connection = new NpgsqlConnection(ServerConnection);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }

    private sealed class FixedClock : IClock
    {
        public DateTimeOffset GetUtcNow() => new(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);
    }
}
