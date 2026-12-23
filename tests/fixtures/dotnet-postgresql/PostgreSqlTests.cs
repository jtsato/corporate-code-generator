using System.Collections.Concurrent;
using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Io.Example.Deliveries.Infra.Persistence.Database;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Npgsql;
using Xunit;

namespace Io.Example.Deliveries.IntegrationTest.Bootstrap.Commons;

/// <summary>
/// What the generated SQLite tests cannot show, on a real PostgreSQL. The smoke
/// `dotnet-postgresql.smoke.test.ts` copies this file into a generated application.
/// </summary>
public sealed class PostgreSqlTests
{
    private const int Requests = 8;

    /// <summary>A database that puts `a` before `B`; the default one of the server may already compare bytes.</summary>
    private const string EnglishDatabase = "TEMPLATE template0 ENCODING 'UTF8' LOCALE_PROVIDER icu ICU_LOCALE 'en-US'";

    [Fact]
    public async Task AnswersOneCreatedAndConflictsForConcurrentCreatesOfOneUniqueValue()
    {
        var cancellationToken = TestContext.Current.CancellationToken;
        await using var application = await Application.StartAsync(cancellationToken);

        // An uncommitted row with the same value is invisible to the check of every request and
        // stops its insert, so all of them pass the check before any of them stores the value.
        await using var blocker = await application.OpenConnectionAsync(cancellationToken);
        await using var transaction = await blocker.BeginTransactionAsync(cancellationToken);
        await ExecuteAsync(blocker, Rows("'same'", 1), cancellationToken);

        var requests = Enumerable.Range(0, Requests)
            .Select(_ => application.Client.PostAsJsonAsync("/deliveries", Delivery("same"), cancellationToken))
            .ToList();
        await application.WaitForBlockedRequestsAsync(Requests, cancellationToken);
        await transaction.RollbackAsync(cancellationToken);

        var statuses = (await Task.WhenAll(requests)).Select(response => response.StatusCode).ToList();

        Assert.Single(statuses, HttpStatusCode.Created);
        Assert.Equal(Requests - 1, statuses.Count(status => status == HttpStatusCode.Conflict));
        Assert.Equal(Enumerable.Repeat("23505", Requests - 1), application.Commands.SqlStates);
    }

    [Fact]
    public async Task AnswersAnInternalErrorAndNoConflictWhenAColumnIsMissing()
    {
        var cancellationToken = TestContext.Current.CancellationToken;
        await using var application = await Application.StartAsync(cancellationToken);
        await using var connection = await application.OpenConnectionAsync(cancellationToken);
        await ExecuteAsync(connection, "ALTER TABLE deliveries DROP COLUMN \"Note\"", cancellationToken);

        var response = await application.Client.PostAsJsonAsync("/deliveries", Delivery("any"), cancellationToken);

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal(["42703"], application.Commands.SqlStates);
        Assert.Contains(application.Log.Errors, error => error is DbUpdateException { InnerException: PostgresException { SqlState: "42703" } });
    }

    [Fact]
    public async Task StoresAndReadsADateWithAnOffset()
    {
        var cancellationToken = TestContext.Current.CancellationToken;
        await using var application = await Application.StartAsync(cancellationToken);
        var id = Guid.NewGuid();

        var created = await application.Client.PostAsJsonAsync(
            "/deliveries",
            new { id, trackingCode = "offset", scheduledAt = "2025-01-01T22:30:00-03:00" },
            cancellationToken);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var read = await application.Client.GetFromJsonAsync<JsonElement>($"/deliveries/{id}", cancellationToken);
        Assert.Equal(new DateTimeOffset(2025, 1, 2, 1, 30, 0, TimeSpan.Zero), read.GetProperty("scheduledAt").GetDateTimeOffset());

        await using var connection = await application.OpenConnectionAsync(cancellationToken);
        Assert.Equal(
            "timestamp with time zone 2025-01-02 01:30:00",
            await ScalarAsync(connection, "SELECT pg_typeof(\"ScheduledAt\") || ' ' || (\"ScheduledAt\" AT TIME ZONE 'UTC') FROM deliveries", cancellationToken));
    }

    [Fact]
    public async Task ReadsTheDefaultPageThroughThePrimaryKey()
    {
        var cancellationToken = TestContext.Current.CancellationToken;
        await using var application = await Application.StartAsync(cancellationToken);
        await using var connection = await application.OpenConnectionAsync(cancellationToken);

        // Enough rows for the planner to prefer the index by itself.
        await ExecuteAsync(connection, Rows("'code-' || number", 20_000), cancellationToken);
        await ExecuteAsync(connection, "ANALYZE deliveries", cancellationToken);

        var page = await application.Client.GetFromJsonAsync<JsonElement>("/deliveries", cancellationToken);
        Assert.Equal(20_000, page.GetProperty("totalItems").GetInt64());

        var query = Assert.Single(application.Commands.Reads, command => command.CommandText.Contains("LIMIT", StringComparison.Ordinal));
        await using var explain = new NpgsqlCommand("EXPLAIN " + query.CommandText, connection);
        foreach (var parameter in query.Parameters) explain.Parameters.Add(parameter);
        var plan = new List<string>();
        await using (var reader = await explain.ExecuteReaderAsync(cancellationToken))
            while (await reader.ReadAsync(cancellationToken)) plan.Add(reader.GetString(0));

        Assert.Contains(plan, line => line.Contains("Index Scan using \"PK_deliveries\"", StringComparison.Ordinal));
        Assert.DoesNotContain(plan, line => line.Contains("Sort", StringComparison.Ordinal));

        var identifiers = page.GetProperty("items").EnumerateArray().Select(item => item.GetProperty("id").GetGuid()).ToList();
        Assert.NotEmpty(identifiers);
        Assert.Equal(identifiers.Order(), identifiers);
    }

    [Fact]
    public async Task SortsTextByItsCharacterCodesWhateverTheCollationOfTheDatabase()
    {
        var cancellationToken = TestContext.Current.CancellationToken;
        await using var application = await Application.StartAsync(cancellationToken, EnglishDatabase);
        await using var connection = await application.OpenConnectionAsync(cancellationToken);

        // U+FF01 and U+1F600 are in the opposite order as UTF-16, the order of the in-memory option.
        string[] ascending = ["B", "D", "a", "c", "\uFF01", "\U0001F600"];
        await ExecuteAsync(
            connection,
            """
            INSERT INTO deliveries ("Id", "TrackingCode", "ScheduledAt", "Note", "DeletionScope")
            SELECT gen_random_uuid(), code, now(), nullif(code, 'c'), 'ACTIVE'
            FROM unnest(ARRAY['c', E'\U0001F600', 'a', 'D', E'\uFF01', 'B']) AS code
            """,
            cancellationToken);

        // Without this the test would pass on a database that compares bytes by itself.
        await using var unsorted = new NpgsqlCommand("SELECT \"TrackingCode\" FROM deliveries ORDER BY \"TrackingCode\"", connection);
        var databaseOrder = await TrackingCodesAsync(unsorted, cancellationToken);
        Assert.Equal(["a", "B", "c", "D"], databaseOrder.Where(code => char.IsAsciiLetter(code[0])));

        Assert.Equal(ascending, await SortedAsync("sort=trackingCode:asc"));
        var query = Assert.Single(application.Commands.Reads, command => command.CommandText.Contains("LIMIT", StringComparison.Ordinal));
        Assert.Equal(ascending.Reverse(), await SortedAsync("sort=trackingCode:desc"));

        // The absent note of `c` goes last in both directions.
        Assert.Equal(["B", "D", "a", "\uFF01", "\U0001F600", "c"], await SortedAsync("sort=note:asc"));
        Assert.Equal(["\U0001F600", "\uFF01", "a", "D", "B", "c"], await SortedAsync("sort=note:desc"));

        var pages = new List<string>();
        for (var page = 0; page < ascending.Length; page++) pages.AddRange(await SortedAsync($"sort=trackingCode:asc&size=1&page={page}"));
        Assert.Equal(ascending, pages);

        // The query of the application without its collation returns the order of the database.
        await using var uncollated = new NpgsqlCommand(query.CommandText.Replace(" COLLATE \"C\"", string.Empty, StringComparison.Ordinal), connection);
        Assert.NotEqual(query.CommandText, uncollated.CommandText);
        foreach (var parameter in query.Parameters) uncollated.Parameters.Add(parameter);
        Assert.Equal(databaseOrder, await TrackingCodesAsync(uncollated, cancellationToken));

        // Two spellings of one letter differ, so no two identifiers tie as the last key of a page.
        Assert.False(Assert.IsType<bool>(await ScalarAsync(connection, "SELECT E'\\u00E9' = E'e\\u0301'", cancellationToken)));

        async Task<List<string>> SortedAsync(string parameters)
        {
            var page = await application.Client.GetFromJsonAsync<JsonElement>($"/deliveries?{parameters}", cancellationToken);

            return page.GetProperty("items").EnumerateArray().Select(item => item.GetProperty("trackingCode").GetString()!).ToList();
        }
    }

    private static async Task<List<string>> TrackingCodesAsync(NpgsqlCommand command, CancellationToken cancellationToken)
    {
        var codes = new List<string>();
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken)) codes.Add(reader.GetString(reader.GetOrdinal("TrackingCode")));

        return codes;
    }

    private static object Delivery(string trackingCode) =>
        new { id = Guid.NewGuid(), trackingCode, scheduledAt = "2025-01-01T00:00:00Z", note = "a note" };

    private static string Rows(string trackingCode, int count) =>
        $"""
        INSERT INTO deliveries ("Id", "TrackingCode", "ScheduledAt", "DeletionScope")
        SELECT gen_random_uuid(), {trackingCode}, now(), 'ACTIVE' FROM generate_series(1, {count}) AS number
        """;

    private static async Task ExecuteAsync(NpgsqlConnection connection, string sql, CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static async Task<object?> ScalarAsync(NpgsqlConnection connection, string sql, CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand(sql, connection);

        return await command.ExecuteScalarAsync(cancellationToken);
    }

    /// <summary>The generated application, unchanged, on a database of its own that exists only during the test.</summary>
    private sealed class Application(string serverConnection, string databaseConnection, string databaseName)
        : WebApplicationFactory<Io.Example.Deliveries.Bootstrap.Program>
    {
        public CommandRecorder Commands { get; } = new();

        public ErrorLog Log { get; } = new();

        public HttpClient Client => field ??= CreateClient();

        public static async Task<Application> StartAsync(CancellationToken cancellationToken, string databaseOptions = "")
        {
            var server = Environment.GetEnvironmentVariable("CODEGEN_POSTGRES_CONNECTION")
                ?? throw new InvalidOperationException("CODEGEN_POSTGRES_CONNECTION is not set.");
            var name = $"ccg_smoke_{Guid.NewGuid():N}";
            await using var connection = new NpgsqlConnection(server);
            await connection.OpenAsync(cancellationToken);
            await ExecuteAsync(connection, $"CREATE DATABASE {name} {databaseOptions}", cancellationToken);

            var application = new Application(server, new NpgsqlConnectionStringBuilder(server) { Database = name }.ConnectionString, name);
            try
            {
                // The first client starts the application, whose Development startup creates the schema.
                _ = application.Client;

                return application;
            }
            catch
            {
                await application.DisposeAsync();
                throw;
            }
        }

        public async Task<NpgsqlConnection> OpenConnectionAsync(CancellationToken cancellationToken)
        {
            var connection = new NpgsqlConnection(databaseConnection);
            await connection.OpenAsync(cancellationToken);

            return connection;
        }

        public async Task WaitForBlockedRequestsAsync(int count, CancellationToken cancellationToken)
        {
            await using var connection = await OpenConnectionAsync(cancellationToken);
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            deadline.CancelAfter(TimeSpan.FromSeconds(30));
            while (await ScalarAsync(
                connection,
                "SELECT count(*) FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'",
                deadline.Token) is not long blocked || blocked < count)
                await Task.Delay(20, deadline.Token);
        }

        public override async ValueTask DisposeAsync()
        {
            await base.DisposeAsync();
            await using var connection = new NpgsqlConnection(serverConnection);
            await connection.OpenAsync(CancellationToken.None);
            await ExecuteAsync(connection, $"DROP DATABASE {databaseName} WITH (FORCE)", CancellationToken.None);
        }

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.UseSetting("ConnectionStrings:Default", databaseConnection);
            builder.ConfigureLogging(logging => logging.AddProvider(Log));
            builder.ConfigureServices(services =>
                services.AddDbContext<ApplicationDbContext>(options => options.AddInterceptors(Commands)));
        }
    }

    private sealed record RecordedCommand(string CommandText, IReadOnlyList<NpgsqlParameter> Parameters);

    /// <summary>The queries the application sends and the SQLSTATE of each one that fails.</summary>
    private sealed class CommandRecorder : DbCommandInterceptor
    {
        public ConcurrentQueue<RecordedCommand> Reads { get; } = new();

        public ConcurrentQueue<string?> SqlStates { get; } = new();

        public override ValueTask<DbDataReader> ReaderExecutedAsync(
            DbCommand command, CommandExecutedEventData eventData, DbDataReader result, CancellationToken cancellationToken = default)
        {
            Reads.Enqueue(new RecordedCommand(
                command.CommandText,
                command.Parameters.Cast<NpgsqlParameter>().Select(parameter => parameter.Clone()).ToList()));

            return ValueTask.FromResult(result);
        }

        public override Task CommandFailedAsync(
            DbCommand command, CommandErrorEventData eventData, CancellationToken cancellationToken = default)
        {
            // Creating the schema of an empty database also fails once, while it looks for a table; only writes matter here.
            if (command.CommandText.Contains("INSERT INTO", StringComparison.Ordinal))
                SqlStates.Enqueue((eventData.Exception as DbException)?.SqlState);

            return Task.CompletedTask;
        }
    }

    private sealed class ErrorLog : ILoggerProvider, ILogger
    {
        public ConcurrentQueue<Exception> Errors { get; } = new();

        public ILogger CreateLogger(string categoryName) => this;

        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            if (logLevel >= LogLevel.Error && exception is not null) Errors.Enqueue(exception);
        }

        public void Dispose()
        {
        }
    }
}
