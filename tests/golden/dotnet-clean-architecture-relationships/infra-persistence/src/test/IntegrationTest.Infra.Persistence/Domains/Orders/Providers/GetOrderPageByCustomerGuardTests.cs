using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

/// <summary>
/// The rules between Order and its Customer. The interleavings are fixed, not timed:
/// the test holds the gate, starts the write, changes the other record, and releases the gate.
/// </summary>
public sealed class GetOrderPageByCustomerGuardTests : IAsyncLifetime
{
    private readonly OrderRepository orderRepository = new();
    private readonly CustomerRepository customerRepository = new();
    private readonly PersistenceTransaction transaction = new();
    private readonly TaskCompletionSource release = new(TaskCreationOptions.RunContinuationsAsynchronously);

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    private CreateOrderProvider Create => new(orderRepository, customerRepository, transaction);

    private UpdateOrderProvider Update => new(orderRepository, customerRepository, transaction);

    private RestoreOrderProvider Restore => new(orderRepository, customerRepository, transaction);

    private DeleteCustomerProvider DeleteParent => new(customerRepository, orderRepository, transaction);

    public async ValueTask InitializeAsync()
    {
        await customerRepository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        }, Token);
        await customerRepository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            Email = "sample-2",
        }, Token);
    }

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    [Fact]
    public async Task RejectsAWriteWhoseParentIsUnknown()
    {
        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => Create.ExecuteAsync(Child(), Token)));
        await StoreChildAsync();
        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => Update.ExecuteAsync(Child(), Token)));
    }

    [Fact]
    public async Task RejectsAWriteWhoseParentIsDeleted()
    {
        await StoreParentAsync();
        await DeleteParentRecordAsync();

        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => Create.ExecuteAsync(Child(), Token)));
        await StoreChildAsync();
        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => Update.ExecuteAsync(Child(), Token)));
    }

    [Fact]
    public async Task RejectsARestoreWhoseParentIsDeleted()
    {
        await StoreParentAsync();
        await StoreChildAsync();
        await DeleteChildAsync();
        await DeleteParentRecordAsync();

        AssertDeletedParent(await Assert.ThrowsAsync<ConflictException>(() => Restore.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token)));
        Assert.Null(await orderRepository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token));
    }

    [Fact]
    public async Task KeepsAParentUntilItsLastActiveChildIsDeleted()
    {
        await StoreParentAsync();
        await StoreChildAsync();

        AssertActiveChildren(await Assert.ThrowsAsync<ConflictException>(() => DeleteParent.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token)));
        await DeleteChildAsync();

        Assert.True(await DeleteParent.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token));
    }

    [Fact]
    public async Task RejectsACreationThatWaitedWhileItsParentWasDeleted()
    {
        await StoreParentAsync();
        var gate = Hold();
        var write = Create.ExecuteAsync(Child(), Token);
        Assert.False(write.IsCompleted);

        await DeleteParentRecordAsync();
        release.SetResult();

        await gate;
        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => write));
        Assert.Null(await orderRepository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token));
    }

    [Fact]
    public async Task RejectsAnUpdateThatWaitedWhileItsParentWasDeleted()
    {
        await StoreParentAsync();
        await StoreChildAsync();
        var gate = Hold();
        var write = Update.ExecuteAsync(Child(), Token);
        Assert.False(write.IsCompleted);

        await DeleteParentRecordAsync();
        release.SetResult();

        await gate;
        AssertMissingParent(await Assert.ThrowsAsync<NotFoundException>(() => write));
    }

    [Fact]
    public async Task RejectsARestoreThatWaitedWhileItsParentWasDeleted()
    {
        await StoreParentAsync();
        await StoreChildAsync();
        await DeleteChildAsync();
        var gate = Hold();
        var restore = Restore.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token);
        Assert.False(restore.IsCompleted);

        await DeleteParentRecordAsync();
        release.SetResult();

        await gate;
        AssertDeletedParent(await Assert.ThrowsAsync<ConflictException>(() => restore));
        Assert.Null(await orderRepository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token));
    }

    [Fact]
    public async Task RejectsADeletionThatWaitedWhileAChildWasStored()
    {
        await StoreParentAsync();
        var gate = Hold();
        var deletion = DeleteParent.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token);
        Assert.False(deletion.IsCompleted);

        await StoreChildAsync();
        release.SetResult();

        await gate;
        AssertActiveChildren(await Assert.ThrowsAsync<ConflictException>(() => deletion));
        Assert.NotNull(await customerRepository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token));
    }

    [Fact]
    public async Task EitherCreatesTheChildOrDeletesItsParent()
    {
        await StoreParentAsync();

        await AssertOneSucceedsAsync(() => Create.ExecuteAsync(Child(), Token));
    }

    [Fact]
    public async Task EitherMovesTheChildOrDeletesItsNewParent()
    {
        await StoreParentAsync();
        await orderRepository.AddAsync(new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        }, Token);

        await AssertOneSucceedsAsync(() => Update.ExecuteAsync(Child(), Token));
    }

    [Fact]
    public async Task EitherRestoresTheChildOrDeletesItsParent()
    {
        await StoreParentAsync();
        await StoreChildAsync();
        await DeleteChildAsync();

        await AssertOneSucceedsAsync(() => Restore.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), Token));
    }

    /// <summary>
    /// The deletion waits right behind the write, so it would run between a check
    /// and a write that did not share one pass through the gate. Either may go first.
    /// </summary>
    private async Task AssertOneSucceedsAsync(Func<Task> start)
    {
        var gate = Hold();
        var write = start();
        var deletion = DeleteParent.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token);
        release.SetResult();

        await gate;
        var failures = new[] { await Record.ExceptionAsync(() => write), await Record.ExceptionAsync(() => deletion) };

        Assert.Single(failures, failure => failure is null);
        Assert.Equal(failures[1] is null, await customerRepository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000003"), Token) is null);
    }

    private Task<bool> Hold() => transaction.ExecuteAsync(async () =>
    {
        await release.Task;
        return true;
    }, Token);

    private Task StoreChildAsync() => orderRepository.AddAsync(new OrderEntity
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Total = 1.5m,
        Status = "sample",
        CustomerId = new Guid("00000000-0000-4000-8000-000000000003"),
    }, Token);

    private Task DeleteChildAsync() => orderRepository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UnixEpoch, Token);

    private Task DeleteParentRecordAsync() => customerRepository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000003"), DateTimeOffset.UnixEpoch, Token);

    private Task StoreParentAsync() => customerRepository.AddAsync(new CustomerEntity
    {
        Id = new Guid("00000000-0000-4000-8000-000000000003"),
        Name = "sample-3",
        Email = "sample-3",
    }, Token);

    private static Order Child() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Total = 1.5m,
        Status = "sample",
        CustomerId = new Guid("00000000-0000-4000-8000-000000000003"),
    };

    private static void AssertMissingParent(NotFoundException exception)
    {
        Assert.Equal("customer.not-found", exception.MessageKey);
        Assert.Equal("Customer was not found.", exception.Message);
    }

    private static void AssertDeletedParent(ConflictException exception)
    {
        Assert.Equal("order.customer-deleted", exception.MessageKey);
        Assert.Equal("Order cannot be restored because its customer is deleted.", exception.Message);
        Assert.Empty(exception.Violations);
    }

    private static void AssertActiveChildren(ConflictException exception)
    {
        Assert.Equal("customer.has-orders", exception.MessageKey);
        Assert.Equal("Customer has active orders.", exception.Message);
        Assert.Empty(exception.Violations);
    }
}
