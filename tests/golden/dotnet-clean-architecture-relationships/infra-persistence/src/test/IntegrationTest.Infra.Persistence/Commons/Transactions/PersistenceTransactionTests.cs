using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Commons.Transactions;

/// <summary>
/// No test waits for time to pass: the first work stays inside the gate until the
/// test releases it, and an ungated second work would already have run when
/// <c>ExecuteAsync</c> returns.
/// </summary>
public sealed class PersistenceTransactionTests
{
    private readonly PersistenceTransaction transaction = new();
    private readonly TaskCompletionSource release = new(TaskCreationOptions.RunContinuationsAsynchronously);

    [Fact]
    public async Task RunsOneWorkAtATime()
    {
        var cancellationToken = TestContext.Current.CancellationToken;
        var secondRan = false;
        var first = Hold();

        var second = transaction.ExecuteAsync(() => Task.FromResult(secondRan = true), cancellationToken);

        Assert.False(secondRan);
        release.SetResult();
        Assert.True(await first);
        Assert.True(await second);
        Assert.True(secondRan);
    }

    [Fact]
    public async Task LeavesTheGateFreeAfterAWorkThatThrows()
    {
        var cancellationToken = TestContext.Current.CancellationToken;

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => transaction.ExecuteAsync<bool>(() => throw new InvalidOperationException(), cancellationToken));
        await Assert.ThrowsAsync<InvalidOperationException>(
            () => transaction.ExecuteAsync(() => Task.FromException<bool>(new InvalidOperationException()), cancellationToken));

        AssertFree();
    }

    [Fact]
    public async Task LeavesTheGateFreeAfterACanceledWait()
    {
        using var cancellation = new CancellationTokenSource();
        var ran = false;
        var first = Hold();
        var waiting = transaction.ExecuteAsync(() => Task.FromResult(ran = true), cancellation.Token);

        await cancellation.CancelAsync();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => waiting);
        Assert.False(ran);
        Assert.False(transaction.ExecuteAsync(() => Task.FromResult(true), new CancellationToken(canceled: true)).IsCompletedSuccessfully);
        var next = transaction.ExecuteAsync(() => Task.FromResult(true), CancellationToken.None);
        Assert.False(next.IsCompleted);
        release.SetResult();
        Assert.True(await first);
        Assert.True(await next);
        AssertFree();
    }

    private Task<bool> Hold() => transaction.ExecuteAsync(async () =>
    {
        await release.Task;
        return true;
    }, CancellationToken.None);

    /// <summary>A free gate runs a finished work before <c>ExecuteAsync</c> returns.</summary>
    private void AssertFree() =>
        Assert.True(transaction.ExecuteAsync(() => Task.FromResult(true), CancellationToken.None).IsCompletedSuccessfully);
}
