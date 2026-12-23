namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;

/// <summary>
/// Runs the writes that depend on a relationship one at a time, so no child is
/// stored or restored while its parent is being deleted. It covers one process:
/// the in-memory data of another instance is separate. The gate is not
/// reentrant, so the work must not call another gated provider.
/// </summary>
public sealed class PersistenceTransaction
{
    private readonly SemaphoreSlim gate = new(1, 1);

    public async Task<TResult> ExecuteAsync<TResult>(Func<Task<TResult>> work, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(work);

        // Outside the try: a canceled wait never entered the gate, so it must not release it.
        await gate.WaitAsync(cancellationToken);

        try
        {
            return await work();
        }
        finally
        {
            gate.Release();
        }
    }
}
