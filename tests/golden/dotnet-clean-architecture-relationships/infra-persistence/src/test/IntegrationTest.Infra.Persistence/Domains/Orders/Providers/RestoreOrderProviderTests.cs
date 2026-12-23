using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Xunit;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Orders.Providers;

public sealed class RestoreOrderProviderTests : IAsyncLifetime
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
    public async Task RestoresADeletedEntity()
    {
        var repository = new OrderRepository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);

        var result = await new RestoreOrderProvider(repository, customerRepository, new PersistenceTransaction()).ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.True(result);
        Assert.NotNull(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
        Assert.Null(await repository.FindDeletedByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    private static OrderEntity Stored() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Total = 1.5m,
        Status = "sample",
        CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
    };
}
