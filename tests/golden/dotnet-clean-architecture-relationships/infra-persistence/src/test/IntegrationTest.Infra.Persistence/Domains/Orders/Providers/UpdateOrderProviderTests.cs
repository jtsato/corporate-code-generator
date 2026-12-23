using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class UpdateOrderProviderTests : IAsyncLifetime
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
    public async Task ReplacesTheStoredEntity()
    {
        var repository = new OrderRepository();
        var provider = new UpdateOrderProvider(repository, customerRepository, new PersistenceTransaction());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        var model = Updated();

        var result = await provider.ExecuteAsync(model, cancellationToken);

        Assert.Equal(model, result);
        Assert.Equal(StoredUpdated(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task ReturnsNullForAnUnknownIdentifier()
    {
        var repository = new OrderRepository();
        var provider = new UpdateOrderProvider(repository, customerRepository, new PersistenceTransaction());
        var cancellationToken = TestContext.Current.CancellationToken;

        var result = await provider.ExecuteAsync(Updated(), cancellationToken);

        Assert.Null(result);
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task KeepsTheInsertionPositionOfTheReplacedEntity()
    {
        var repository = new OrderRepository();
        var provider = new UpdateOrderProvider(repository, customerRepository, new PersistenceTransaction());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(StoredModel(), cancellationToken);

        var page = await new GetOrderPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([StoredModel(), OtherModel()], page.Items);
    }

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = new OrderRepository();
        var provider = new UpdateOrderProvider(repository, customerRepository, new PersistenceTransaction());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(Updated(), new CancellationToken(canceled: true)));

        Assert.Equal(Stored(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    private static OrderEntity Stored()
    {
        return new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
    }

    private static OrderEntity StoredUpdated()
    {
        return new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        };
    }

    private static OrderEntity Other()
    {
        return new OrderEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        };
    }
    private static Order StoredModel()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
    }

    private static Order Updated()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        };
    }

    private static Order OtherModel()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        };
    }
}
