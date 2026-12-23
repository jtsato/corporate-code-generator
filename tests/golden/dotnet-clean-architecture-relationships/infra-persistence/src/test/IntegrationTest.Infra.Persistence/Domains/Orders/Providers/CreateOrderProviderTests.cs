using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class CreateOrderProviderTests : IAsyncLifetime
{
    private readonly CustomerRepository customerRepository = new();

    public async ValueTask InitializeAsync()
    {
        await customerRepository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        }, TestContext.Current.CancellationToken);
        await customerRepository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            Email = "sample-2",
        }, TestContext.Current.CancellationToken);
    }

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    [Fact]
    public async Task StoresTheEntityThroughTheRepository()
    {
        var repository = new OrderRepository();
        var provider = new CreateOrderProvider(repository, customerRepository, new PersistenceTransaction());
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
        var expected = new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var result = await provider.ExecuteAsync(model, cancellationToken);

        Assert.Equal(model, result);
        Assert.Equal(expected, await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task RejectsAnIdentifierAlreadyStored()
    {
        var repository = new OrderRepository();
        var provider = new CreateOrderProvider(repository, customerRepository, new PersistenceTransaction());
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
        await provider.ExecuteAsync(model, cancellationToken);

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(model, cancellationToken));

        Assert.Equal("order.already-exists", exception.MessageKey);
        Assert.Equal("Order already exists.", exception.Message);
        Assert.Equal(["id"], exception.Violations.Select(violation => violation.Field));
        Assert.All(exception.Violations, violation => Assert.Equal("common.conflict.value.duplicate", violation.MessageKey));
    }

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = new OrderRepository();
        var provider = new CreateOrderProvider(repository, customerRepository, new PersistenceTransaction());
        var model = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(model, new CancellationToken(canceled: true)));

        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken));
    }
}
