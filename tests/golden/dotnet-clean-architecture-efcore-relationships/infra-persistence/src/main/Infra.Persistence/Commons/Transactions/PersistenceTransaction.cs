using System.Data;
using Microsoft.EntityFrameworkCore;
using Io.Example.Diamond.Infra.Persistence.Database;

namespace Io.Example.Diamond.Infra.Persistence.Commons.Transactions;

/// <summary>
/// Runs a write that depends on a relationship in one database transaction. The
/// work locks every row it relies on before it checks any of them, so no child is
/// stored or restored while its parent is being deleted. Transactions do not nest,
/// so the work must not call another provider that opens one.
/// </summary>
public sealed class PersistenceTransaction(ApplicationDbContext context)
{
    public async Task<TResult> ExecuteAsync<TResult>(Func<Task<TResult>> work, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(work);

        // PostgreSQL locks rows and SQLite admits one writer. Without either, a check would prove nothing.
        if (context.Database.ProviderName is not ("Npgsql.EntityFrameworkCore.PostgreSQL" or "Microsoft.EntityFrameworkCore.Sqlite"))
            throw new NotSupportedException($"The relationship rules have no row locks for the database provider '{context.Database.ProviderName}'.");

        // An entity read before the locks could be out of date.
        context.ChangeTracker.Clear();

        // Read committed, whatever the default of the database: a check must see what was committed while it waited for a lock.
        await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, cancellationToken);
        var result = await work();
        await transaction.CommitAsync(cancellationToken);

        return result;
    }
}
